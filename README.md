# SLK Pre-Interview Project

**Name: 장수정**
**Date: 2026-03-02**

---
# Executive Summary
본 설계는 조직 단위 메세지 공급자 선택 요구사항을 만족하면서,
기존 단일 공급자 기반 구조를 안전하게 확장하는 것을 목표로 하였습니다.

핵심 설계 방향은 다음 세 가지 입니다.
1. 공급자 API 차이를 추상화하여 확장성 확보
2. 조직 단위 설정 기반 멀티 테넌시 대응
3. 운영 리스크를 고려한 UX 및 점진적 마이그레이션 전략 포함

본 설계는 과도한 복잡성을 피하고,
실제 서비스 운영에서 유지보수가 가능한 수준의 확장성을 목표로 하였습니다.

---
# 1. Problem Reframing
이 과제의 본질은 단순히 "공급자를 추가하는 것"이 아니라,

- 조직 단위 설정이 가능해야 하며
- 공급자별 API 차이를 흡수해야 하고
- 향후 공급자가 추가되어도 기존 코드 변경을 최소화해야 한다는 점입니다.

따라서 설계의 초점은 **확장 가능성과 변경에 강한 구조**에 두었습니다.

---
## Architecture Diagram

```mermaid
flowchart TD
    Client["Client / UI"] --> API["Controller"]
    API --> UC["SendMessageUseCase"]
    UC --> RES["OrgProviderResolver"]
    RES --> DB[("org_message_provider_settings")]
    RES --> FACT["ProviderFactory"]
    FACT --> P1["CloudMessageProvider"]
    FACT --> P2["ProviderB - future"]
    FACT --> P3["ProviderC - future"]
    UC --> LOG[("message_delivery_attempts")]
```

---
# 2. Key Design Questions
설계 과정에서 스스로에게 다음 질문을 던졌습니다:
1. 공급자 분기는 어디에서 처리하는 것이 가장 유연한가?
2. 공급자 API 차이는 어느 계층에서 흡수해야 하는가?
3. 조직 설정은 어떻게 저장해야 확장에 유리한가?
4. 기존 CloudMessage 구조는 어떻게 안전하게 유지할 것인가?
5. 장애 및 재시도 로직은 어느 계층에 두는 것이 적절한가?

---

# 3. Design Options & Trade-offs
## 3.1 공급자 분기 방식
### Option A : if-else 기반 분기
- 구현이 단순함
- 공급자 추가 시 분기 코드 증가
- 기술 부채 가능성

### Option B : Strategy Pattern 기반 구조
- 확장 용이
- 책임 분리 명확
- 초기 설계 비용 필요

→ **Strategy Pattern 선택**
이유 : 
향후 공급자가 계속 추가될 가능성을 고려했을 때,
분기문 방식은 유지보수 비용 증가로 이어질 수 있다고 판단했습니다.

---
## 3.2 조직 설정 저장 방식
### Option A : organizations 테이블에 provider_type 컬럼 추가
- 단순
- 향후 다중 공급자 지원 시 확장 어려움

### Option B : 별도 설정 테이블 생성
- 유연선 확보
- 설정 이력 관리 가능

→ **별도 설정 테이블 선택**

---
## 3.3 재시도 전략 위치
### Option A : Controller 레벨
- 책임 혼재

### Option B : UseCase/Application Layer
- 비즈니스 로직과 가까움
- 책임 분리 명확

→ **Application Layer 선택**

---
# 4. Final Architecture
## Architecture Overview
- Controller
- Application Layer (Use Case)
- Domain Layer (Provider Interface)
- Infrastructure Layer (Provider 구현체)
- Persistence Layer

공급자 API 차이는 Infrastructure Layer에서 흡수하고,
Application Layer는 추상화된 인터페이스만 의존하도록 설계하였습니다.

---
## Request Flow
1. 클라이언트 → 메세지 발송 요청
2. 조직 설정 조회
3. Provider Resolver가 해당 공급자 선택
4. 공급자 구현제에서 실제 API 호출
5. 결과 저장
6. 응답 변환

---
# 5. Database Design Overview
## organizations
- id(PK)
- name
- created_at

## org_message_provider_settings
- id(PK)
- org_id(FK)
- provider_type
- created_at

## message_delivery_attempts
- id
- message_request_id
- provider_response
- success
- attempted_at

---
# 6. Migration & Rollout Strategy 
1. 설정 테이블 추가
2. 모든 조직 기본값 = CloudMessage
3. 기존 로직을 Provider 인터페이스 기반 구조로 교체
4. Feature Flag 기반 점진 배포
5. 모니터링 후 신규 공급자 활성화

## Rollback 전략
- 조직 설정을 CloudMessage로 즉시 변경 가능
- 기존 구현 유지

---
# 7. Operational Considerations
- 공급자 API 장애 시 재시도 정책 적용
- 모든 발송 결과 로그 저장
- 관리자 UI에서 테스트 발송 제공
- 공급자 변경 시 경고 UX 적용

---
# 8. UI/UX Decision Rationale
공급자 변경은 과금 및 발송 실패 리스크가 있으므로 : 
1. 저장 전 테스트 발송 필수
2. 변경 시 경고 모달 제공
3. 실패 시 기존 설정 유지

운영 리스크 최소화를 UX 설계에 반영하였습니다.

---
# 9. What I Intentionally Avoided

- 메세지 큐 시스템 도입
- 분산 트랜잭션 설계
- 글로벌 멀티리전 아키텍처

이유: 
현재 요구사항 범위를 벗어나며,
복잡성 증가 대비 실질적 이점이 크지 않다고 판단했습니다.

---
# 10. Reflection 
이번 설계를 통해 기능 구현 자체보다
의사결정 근거와 트레이드오프 설명이
아키텍처 설계에서 더욱 중요하다는 점을 다시 인식하게 되었습니다.

---
# Appendix: Minimal Reference Code
설계 의도를 보여주기 위한 최소 코드 스켈레톤은 `./sample-code` 폴더에 포함했습니다.

---
# Part A. Server Execution Plan

## Phase 1: Schema Preparation
목표: 조직별 Provider 설정을 저장할 구조 마련

- org_message_provider_settings 테이블 생성
- 모든 조직 기본값 = CloudMessage
- DB Migration Script 작성

산출물:
- Migration SQL
- ERD 업데이트

---

## Phase 2: Provider Abstraction 도입
목표: 공급자 API 차이 추상화

- MessageProvider 인터페이스 정의
- 기존 CloudMessage 구현체를 Adapter 형태로 리팩토링

산출물:
- Provider Interface
- CloudMessageAdapter

---

## Phase 3: Resolver & Factory 구현
목표: 조직 설정 기반 Provider 선택 구조 도입

- OrgProviderResolver 구현
- ProviderFactory 구현
- UseCase에서 직접 분기 제거

산출물:
- Resolver 코드
- Factory 코드

---

## Phase 4: Application Layer Refactoring
목표: UseCase가 추상화에만 의존하도록 수정

- SendMessageUseCase가 MessageProvider 인터페이스만 참조
- 재시도 정책 Application Layer에 위치

산출물:
- 리팩토링된 UseCase

---

## Phase 5: Gradual Rollout Strategy
목표: 운영 리스크 최소화

- Feature Flag 도입
- 일부 조직부터 적용
- 모니터링 후 점진 확대

산출물:
- 배포 전략 문서

---
# Part B. UI Design

## Screen Flow

1. 관리자 → 조직 설정 진입
2. 현재 Provider 표시
3. 변경 버튼 클릭
4. 신규 Provider 선택
5. 필수 값 입력 (API Key 등)
6. 테스트 발송
7. 성공 시 저장 버튼 활성화
8. 최종 확인 모달
9. 설정 저장

---

## UI Decision Rationale

### 즉시 저장 vs 테스트 후 저장
- 대안: 즉시 저장
- 선택: 테스트 후 저장
- 이유: 발송 실패 리스크 최소화

### Provider 변경 시 경고 UX
- 과금 및 실패 리스크 존재
- 모달 + 요약 경고 제공

---

## Edge Cases

### 테스트 실패
→ 저장 버튼 비활성화 + 상세 오류 메시지

### 필수 값 누락
→ 실시간 유효성 검증

### Provider 변경 직후 장애 발생
→ 관리자 경고 배너 표시

---
# AI Utilization Disclosure

본 과제 수행 과정에서 AI 도구를 보조적으로 활용하였습니다.
다만 설계 방향과 기술적 의사결정은 본인의 판단을 기반으로 하였습니다.

---

## 1. 활용 목적

- 설계 대안 정리 보조
- 문서 구조 정리
- Mermaid 다이어그램 문법 검증
- Git 충돌 해결 과정 지원

---

## 2. 사용한 프롬프트 예시

### Prompt 1
"조직별로 다른 메시지 공급자를 선택할 수 있도록 설계할 때 고려해야 할 아키텍처 패턴은 무엇인가?"

의도:
→ Strategy Pattern, Factory Pattern 등 후보 탐색

결과 활용:
→ Strategy Pattern 기반 구조 선택
→ Resolver + Factory 구조 설계

---

### Prompt 2
"멀티 테넌시 환경에서 외부 API Provider를 확장 가능하게 설계하는 방법"

의도:
→ 확장성과 변경 비용 최소화 관점 점검

결과 활용:
→ Application Layer가 추상화 인터페이스에만 의존하도록 구조 보강

---

### Prompt 3
"운영 리스크를 최소화하는 설정 변경 UX 설계 방법"

의도:
→ 실수 방지 UX 전략 탐색

결과 활용:
→ 테스트 발송 후 저장
→ 변경 경고 모달 도입
→ 실패 시 기존 설정 유지 전략 설계

---

## 3. AI 활용에 대한 판단

AI는 설계 대안을 빠르게 탐색하는 데 도움을 주었으나,
최종 구조 선택과 트레이드오프 판단은 요구사항과 운영 환경을 고려하여
직접 의사결정을 수행하였습니다.