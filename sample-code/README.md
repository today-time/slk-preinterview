# Sample Code (Minimal)

이 코드는 “전체 구현”이 아니라,  
설계 의도를 보여주기 위한 최소 스켈레톤입니다.

포함된 내용:
- Provider 추상화(IMessageProvider)
- 조직 설정 기반 Provider 선택(Resolver)
- ProviderFactory를 통한 구현체 생성
- SendMessageUseCase가 인터페이스에만 의존하는 구조

실서비스에서는:
- NestJS DI(Injectable)
- Repository/ORM(TypeORM/Prisma 등)
- 인증/권한, 입력 검증, 로깅/모니터링
등이 추가됩니다.