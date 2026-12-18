pub mod format;
pub mod search;
pub mod tokenizer;

use std::alloc::{alloc as std_alloc, dealloc as std_dealloc, Layout};
use std::ptr;
use std::slice;
use std::sync::Mutex;

use format::{FormatError, RagIndex};
use search::{SearchRequest, SearchResponse};

static INDEX: Mutex<Option<RagIndex>> = Mutex::new(None);

pub fn pack_ptr_len(ptr: u32, len: u32) -> u64 {
    ((ptr as u64) << 32) | (len as u64)
}

pub fn unpack_ptr_len(packed: u64) -> (u32, u32) {
    ((packed >> 32) as u32, (packed & 0xffff_ffff) as u32)
}

pub fn load_index_bytes(bytes: &[u8]) -> Result<usize, FormatError> {
    let idx = RagIndex::decode(bytes)?;
    let count = idx.chunks.len();
    let mut guard = INDEX
        .lock()
        .map_err(|_| FormatError::TooLarge("global index mutex poisoned".to_string()))?;
    *guard = Some(idx);
    Ok(count)
}

pub fn search_json_bytes(req_bytes: &[u8]) -> Vec<u8> {
    let resp = match serde_json::from_slice::<SearchRequest>(req_bytes) {
        Ok(req) => match INDEX.lock() {
            Ok(guard) => match guard.as_ref() {
                Some(idx) => idx.search(&req),
                None => SearchResponse::error("RAG index is not loaded"),
            },
            Err(_) => SearchResponse::error("RAG index mutex poisoned"),
        },
        Err(err) => SearchResponse::error(format!("invalid search request JSON: {}", err)),
    };

    serde_json::to_vec(&resp).unwrap_or_else(|_| {
        b"{\"ok\":false,\"mode\":\"bm25\",\"total_chunks\":0,\"results\":[],\"error\":\"serialization failed\"}"
            .to_vec()
    })
}

/// Allocates `len` byte-aligned bytes inside WASM linear memory.
#[no_mangle]
pub extern "C" fn alloc(len: usize) -> *mut u8 {
    if len == 0 {
        return ptr::null_mut();
    }
    let layout = match Layout::from_size_align(len, 1) {
        Ok(l) => l,
        Err(_) => return ptr::null_mut(),
    };
    // SAFETY: layout has non-zero size and alignment 1.
    unsafe { std_alloc(layout) }
}

/// Frees `len` bytes previously returned by `alloc(len)`.
#[no_mangle]
pub extern "C" fn dealloc(ptr: *mut u8, len: usize) {
    if ptr.is_null() || len == 0 {
        return;
    }
    if let Ok(layout) = Layout::from_size_align(len, 1) {
        // SAFETY: caller passes pointer/length previously created by `alloc(len)`.
        unsafe { std_dealloc(ptr, layout) }
    }
}

/// Decodes a `KBRAG001` binary index buffer into the global singleton.
/// Returns chunk count (`>= 0`) on success, or negative error code on failure.
#[no_mangle]
pub extern "C" fn load_index(ptr: *const u8, len: usize) -> i32 {
    if ptr.is_null() || len == 0 {
        return -1;
    }
    // SAFETY: host guarantees [ptr, ptr + len) is valid initialized memory.
    let bytes = unsafe { slice::from_raw_parts(ptr, len) };
    match load_index_bytes(bytes) {
        Ok(chunk_count) => chunk_count as i32,
        Err(_) => -2,
    }
}

/// Executes a JSON search query against the loaded global index.
/// Returns `((out_ptr as u64) << 32) | (out_len as u64)` where `out_ptr`
/// is allocated via `alloc(out_len)` and must be freed via `dealloc(out_ptr, out_len)`.
#[no_mangle]
pub extern "C" fn search_json(req_ptr: *const u8, req_len: usize) -> u64 {
    let out_bytes = if req_ptr.is_null() || req_len == 0 {
        serde_json::to_vec(&SearchResponse::error("empty search request")).unwrap_or_default()
    } else {
        // SAFETY: host guarantees [req_ptr, req_ptr + req_len) is valid initialized memory.
        let req_bytes = unsafe { slice::from_raw_parts(req_ptr, req_len) };
        search_json_bytes(req_bytes)
    };

    if out_bytes.is_empty() {
        return 0;
    }

    let out_ptr = alloc(out_bytes.len());
    if out_ptr.is_null() {
        return 0;
    }

    // SAFETY: `out_ptr` has `out_bytes.len()` writable bytes allocated by `alloc`.
    unsafe {
        ptr::copy_nonoverlapping(out_bytes.as_ptr(), out_ptr, out_bytes.len());
    }

    pack_ptr_len(out_ptr as u32, out_bytes.len() as u32)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::format::RawChunkInput;

    #[test]
    fn c_abi_json_search_roundtrip_and_alloc_lifecycle() {
        let idx = RagIndex::from_raw_chunks(vec![RawChunkInput {
            chunk_id: "profile#c01".to_string(),
            doc_id: "profile-naufal-ananta".to_string(),
            title: "Naufal Ananta Profile".to_string(),
            category: "profile".to_string(),
            source_label: "Portfolio CV".to_string(),
            source_url: "https://www.naufalananta.software".to_string(),
            priority: 1.2,
            tags: vec!["ieee".to_string(), "telkom-university".to_string()],
            section_heading: "Education".to_string(),
            content: "Telkom University Purwokerto S1 RPL GPA 3.52 IEEE Xplore #11804203 EPrT 473."
                .to_string(),
            vector: Some(vec![0.25, 0.5, 0.75, 0.1]),
        }])
        .unwrap();

        let encoded = idx.encode();
        let loaded = load_index(encoded.as_ptr(), encoded.len());
        assert_eq!(loaded, 1);

        let req_json = serde_json::json!({
            "query": "Berapa IPK Naufal dan skor EPrT?",
            "top_k": 5,
            "query_embedding": [0.25, 0.5, 0.75, 0.1]
        });
        let req_bytes = serde_json::to_vec(&req_json).unwrap();
        let resp_bytes = search_json_bytes(&req_bytes);
        let resp: SearchResponse = serde_json::from_slice(&resp_bytes).unwrap();

        assert!(resp.ok);
        assert_eq!(resp.mode, "hybrid");
        assert_eq!(resp.total_chunks, 1);
        assert_eq!(resp.results.len(), 1);
        assert_eq!(resp.results[0].doc_id, "profile-naufal-ananta");

        // Verify alloc/dealloc and 32-bit packing contract
        let ptr = alloc(64);
        assert!(!ptr.is_null());
        unsafe {
            ptr::write_bytes(ptr, 0xAB, 64);
        }
        dealloc(ptr, 64);

        let packed = pack_ptr_len(0x0012_3456, 0x0000_0789);
        assert_eq!(unpack_ptr_len(packed), (0x0012_3456, 0x0000_0789));
    }
}
