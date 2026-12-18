import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '10s', target: 20 },
    { duration: '20s', target: 50 },
    { duration: '15s', target: 50 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<300'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate==1'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://loadbalancer:80';

export default function () {
  const resTickets = http.get(`${BASE_URL}/tickets`);
  check(resTickets, {
    'GET /tickets status 200': (r) => r.status === 200,
    'GET /tickets has X-Handled-By': (r) => Boolean(r.headers['X-Handled-By']),
  });

  const resCategories = http.get(`${BASE_URL}/categories`);
  check(resCategories, {
    'GET /categories status 200': (r) => r.status === 200,
    'GET /categories has X-Handled-By': (r) => Boolean(r.headers['X-Handled-By']),
  });

  sleep(0.3);
}