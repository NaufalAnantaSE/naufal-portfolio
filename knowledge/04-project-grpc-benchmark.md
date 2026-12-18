---
id: "project-rest-vs-grpc"
title: "REST vs gRPC Microservice Benchmark (IEEE Xplore #11804203)"
category: "project"
tags: ["nestjs", "grpc", "rest", "protobuf", "http2", "k6", "prometheus", "grafana", "docker", "aws-ec2", "ieee", "skripsi", "benchmark"]
source_label: "IEEE Xplore #11804203 · GitHub"
source_url: "https://ieeexplore.ieee.org/abstract/document/11804203"
updated_at: "2026-12-18"
visibility: "public"
priority: 1.2
---

# REST vs gRPC Microservice Benchmark (IEEE Xplore #11804203)

## Publication & Research Overview (Skripsi & Publikasi IEEE)

- **Paper Title:** *"Comparative Analysis of REST API and gRPC Performance on NestJS Framework-Based Micro-Service Architecture"*
- **Authors:** **Naufal Ananta** (First Author & Presenter / Penulis Pertama), M. L. L. Usman, R. Adhitama
- **Conference:** 10th ICITISEE 2026 (Co-sponsored by IEEE Indonesia Section), Yogyakarta, Indonesia — November 5, 2026
- **IEEE Xplore URL:** https://ieeexplore.ieee.org/abstract/document/11804203 (Document `#11804203`)
- **Public Repository:** https://github.com/NaufalAnantaSE/performance-comparative-analysis (branch `development`)
- **Academic Result:** Telkom University Purwokerto S1 Software Engineering Undergraduate Thesis (Skripsi / Tugas Akhir) awarded **Grade A (Nilai A)**.

## Controlled NestJS 11 Monorepo Architecture

To guarantee a fair, apples-to-apples empirical benchmark where **only transport protocol and serialization overhead vary**, both services live inside a single **NestJS 11.0.1** monorepo sharing identical business logic and database queries:

1. **Shared Business Library (`libs/shared-business`):** Contains the `Product` TypeORM (`0.3.28`) entity and `SharedBusinessService` connected to PostgreSQL (`pg`). On `onModuleInit`, it deterministically seeds four byte-exact payload records: `1KB` (`1,024 B`), `10KB` (`10,240 B`), `100KB` (`102,400 B`), and `1MB` (`1,048,576 B`).
2. **REST Microservice (`apps/rest-service`):** Express HTTP/1.1 + JSON endpoint (`GET /products/:payloadType`, port `3000`) delegating directly to `SharedBusinessService.getProductByPayloadType`.
3. **gRPC Microservice (`apps/grpc-service`):** `@nestjs/microservices` + `@grpc/grpc-js` + `@grpc/proto-loader` serving HTTP/2 + `proto3` (`product.ProductService/GetProduct`, port `5000`) over the exact same `SharedBusinessService` method, translating missing rows to gRPC `status.NOT_FOUND`.
4. **Cloud Infrastructure & Observability:** Multi-stage `node:22-alpine` Docker containers run with `network_mode: "host"` on isolated **AWS EC2** instances (eliminating Docker bridge NAT jitter). Host CPU, memory, and network metrics are scraped at `1s` intervals via **Node Exporter** + **Prometheus** and visualized alongside K6 latency distributions in **Grafana**.

## Experimental Matrix (144 Automated K6 Runs) & Key Empirical Findings

Automated Bash orchestrators (`automation-k6-grpc.sh`, `automation-k6-rest.sh`) execute a rigorous **144-run load matrix** (`72` gRPC + `72` REST):
- **Dimensions:** `4` payload sizes (`1KB`, `10KB`, `100KB`, `1MB`) × (`3` fixed constant-VU tiers `[50, 100, 200]` × `5` repeats of `5m` steady-state + `3` ramp-up runs `10 -> 200 VUs` over `10m` plus `30s` teardown) × `2` protocols = **144 K6 load runs**.
- **Thermal & GC Isolation:** Enforced `90s` inter-run and `200s` inter-payload cooldown periods between test executions.

### Core Engineering Findings (Temuan Utama)
- **Peak Throughput Gain (+45.9% RPS):** On small-to-medium payloads (`1 KB – 10 KB`), gRPC outperformed REST by up to **+45.9% peak requests per second (RPS)** thanks to compact binary Protobuf serialization and HTTP/2 stream multiplexing.
- **100 KB Tipping Point — HTTP/2 TCP Head-of-Line (HoL) Blocking:** At `>= 100 KB` payloads under high concurrency (`100–200` VUs), multiplexing large binary frames over a single persistent TCP connection triggers **TCP Head-of-Line (HoL) Blocking**, causing gRPC P95 latency to degrade relative to multi-connection HTTP/1.1 REST.
- **Practical Architectural Rule:** Use gRPC/Protobuf for high-frequency internal microservice RPC with small-to-medium payloads (`<= 10–50 KB`); for bulk payloads (`>= 100 KB`) under high concurrency, enable multi-channel gRPC connection pooling, streaming chunks, or evaluate HTTP/1.1 REST / HTTP/3 alternatives.

## Curated Code Highlights

### 1. Protobuf v3 Contract (`apps/grpc-service/src/product.proto`)

```protobuf
syntax = "proto3";
package product;

service ProductService {
  rpc GetProduct (PayloadRequest) returns (ProductResponse);
}

message PayloadRequest {
  string payloadType = 1;
}

message ProductResponse {
  int32 id = 1;
  string name = 2;
  string price = 3;
  string payloadType = 4;
  string description = 5;
}
```

### 2. Symmetric NestJS gRPC & REST Controllers (`grpc-service.controller.ts` & `rest-service.controller.ts`)

```ts
@Controller()
export class GrpcServiceController {
  constructor(private readonly sharedBusinessService: SharedBusinessService) {}

  @GrpcMethod('ProductService', 'GetProduct')
  async getProduct(payload: { payloadType: string }) {
    const product = await this.sharedBusinessService.getProductByPayloadType(payload.payloadType);
    if (!product) {
      throw { code: status.NOT_FOUND, message: `Product with payload type ${payload.payloadType} not found` };
    }
    return product;
  }
}

@Controller('products')
export class RestServiceController {
  constructor(private readonly sharedBusinessService: SharedBusinessService) {}

  @Get(':payloadType')
  async getProducts(@Param('payloadType') payloadType: string) {
    const product = await this.sharedBusinessService.getProductByPayloadType(payloadType);
    if (!product) throw new NotFoundException(`Payload ${payloadType} not found`);
    return product;
  }
}
```

### 3. Byte-Exact Payload Seeder & Sanitized K6 gRPC Harness (`shared-business.service.ts` & `load-test-grpc.js`)

```ts
private generateExactPayload(kbSize: number): string {
  const bytesNeeded = kbSize * 1024;
  const baseString = 'PayloadData-';
  const repeatCount = Math.floor(bytesNeeded / baseString.length);
  const remainder = bytesNeeded % baseString.length;
  return baseString.repeat(repeatCount) + baseString.substring(0, remainder);
}
```

```js
const client = new grpc.Client();
client.load([], '../../apps/grpc-service/src/product.proto');

export default function () {
  if (!connected) {
    client.connect(__ENV.GRPC_TARGET || '<EC2_TARGET_HOST>:5000', { plaintext: true });
    connected = true;
  }
  const response = client.invoke('product.ProductService/GetProduct', { payloadType: PAYLOAD });
  check(response, { 'grpc status is OK': (r) => r && r.status === grpc.StatusOK });
}
```
