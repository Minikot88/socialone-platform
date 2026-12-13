import http from 'k6/http'
import { check, sleep } from 'k6'

export const options = {
  vus: 5,
  duration: '30s',
  thresholds: { http_req_failed: ['rate==0'], checks: ['rate==1'] },
}

// Fixed loopback target and read-only application paths. Never contact a provider.
const base = 'http://127.0.0.1:18014'
const paths = ['/api/v1/health', '/api/v1/ready', '/api/v1/market/catalog', '/api/v1/shop/products', '/v4/th/']
export default function () {
  for (const path of paths) {
    const response = http.get(base + path, { redirects: 0, tags: { route: path } })
    check(response, { 'local HTTP 200': r => r.status === 200 })
  }
  sleep(0.5)
}
