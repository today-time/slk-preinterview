# SLK Pre-Interview - Notes

---

# 1. Initial Thoughts

처음에는 organizations 테이블에 provider_type 컬럼만 추가하면 되지 않을까 생각했다.  
하지만 곧 다음 문제가 떠올랐다:

- 공급자 API 구조가 다르면?
- 공급자가 늘어나면 분기문이 커진다
- 테스트 발송/검증 UX가 없으면 운영 리스크가 크다

결론적으로 “빠른 구현”보다 “변경에 강한 구조”가 더 중요하다고 판단했다.

---

# 2. Architecture Brainstorm

## 공급자 분기 위치
- Controller에서 분기: 로직이 비대해지고 책임 혼재
- Service 내부 분기: 가능하지만 Provider 확장 시 변경폭 큼
- Resolver + Factory: 설정 조회/선택 책임을 분리할 수 있음

→ Resolver 도입이 가장 납득 가능한 책임 분리라고 판단.

## 추상화 방식
- 단순 interface만 두고 구현체에서 알아서 처리
- Adapter + Strategy 조합

→ Provider 인터페이스(IMessageProvider)를 중심으로 Strategy로 교체 가능하게 두고,  
구현체 내부에서 Adapter처럼 외부 API 차이를 매핑하는 방향 선택.

---

# 3. Rejected Ideas

- Kafka/Queue 기반 비동기 처리  
  → 과제 스코프 대비 과도하고, 핵심(조직별 공급자 선택)과 거리가 있음

- 장애 시 자동 fallback(공급자 A 실패하면 B로 자동 전환)  
  → 운영 정책/과금/브랜드/템플릿 차이로 인해 단순 자동전환은 위험할 수 있음  
  → 스코프 밖으로 판단하여 제외(대신 재시도 + 명확한 에러 로깅)

- 분산 트랜잭션  
  → 메시지 발송 특성상 불필요. 로그/추적이 더 중요.

---

# 4. DB 설계 고민

Option 1) organizations에 provider_type 컬럼
- 장점: 단순
- 단점: 향후 설정 확장/이력 관리 어려움

Option 2) org_message_provider_settings 테이블 분리
- 장점: 확장/이력/보안(credential 분리) 유리
- 단점: 조인 증가

→ 확장성 관점에서 Option 2 선택.

---

# 5. Retry / Logging 고민

- 재시도 로직을 Provider 내부에 넣으면 공급자별 정책이 달라져서 복잡해질 수 있음
- UseCase/Application Layer에 두면 “업무 정책”으로 관리 가능

→ 기본 재시도 정책은 Application Layer에 두는 것이 납득 가능하다고 판단.  
단, 공급자별 rate limit / error code는 Provider 구현체에서 retryable 여부만 판단해 공통으로 올린다.

---

# 6. UX 고민 (운영 관점)

공급자 변경은 “발송 실패” 뿐 아니라 “과금” 리스크도 있다.

따라서 UI에 반영할 UX 안전장치:
- 변경 시 경고(과금/발송 실패 가능성)
- 저장 전 테스트 발송
- 실패 시 기존 설정 유지

---

# 7. AI Usage Log (투명성)

## Prompt 1
"조직별 메시지 공급자 선택 구조 설계 + 트레이드오프 정리"

AI Output
- Strategy/Factory 구조 제안
- Resolver 계층 제안

My Decision
- 메시지 큐/분산 시스템 언급은 제거
- 스코프 내에서 “확장성 + 단순성” 균형을 최우선

## Prompt 2
"PostgreSQL 테이블 설계(설정/로그/시도 로그)"

AI Output
- requests / attempts 분리
- 설정 테이블 분리

My Decision
- 불필요한 컬럼 제거(과제 범위 최소화)
- 시도 로그(attempts)만 남겨 추적 가능성 유지

## Prompt 3
"NestJS 스켈레톤 코드"

AI Output
- 인터페이스 + UseCase 구조

My Decision
- 코드 양을 최소로 유지(의도 설명이 목표)
- DI/Repository는 “확장 포인트”로만 표현
