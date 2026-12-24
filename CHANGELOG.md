# Changelog

All notable changes to PERO-J are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
This project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Bug Fixes

- Gate challenge action by state and add bet slip to market page ([`5572931`](../../commit/557293163f1ca5b1b31800d2881757b18e205bb3))

- Invalidate distinct functions cache across replicas ([`742b133`](../../commit/742b13310f594a10fce6c72b5fd7e043547eb5cb))

- Restore api.js and redis.js truncated by merge e4ff360 ([`37bbcd0`](../../commit/37bbcd0ad1a1ed9afd6e1fc734355e094045bc4e))

- Add bounded raw_topics validation guard ([`e6762f4`](../../commit/e6762f4d4d6255b26b8c9e25c6f43f476e1c03f1))

Closes [#1292](../../issues/1292), Closes [#1293](../../issues/1293), Closes [#1294](../../issues/1294), Closes [#1295](../../issues/1295)


- Add indexer/scripts/generate-openapi.js referenced by prestart ([`4895d4a`](../../commit/4895d4a24c8e19b71a13c4d5c546cb51405a73fd))

Closes [#1300](../../issues/1300), Closes [#1301](../../issues/1301), Closes [#1302](../../issues/1302), Closes [#1304](../../issues/1304)


- Decode contract addresses (C...) in extractAddresses and add depth guard ([`b461b0e`](../../commit/b461b0e51a6f0f550d866effe63d7cd93e97e9eb))

- Make the oracle the single council inactivity monitor with one dedup key per dispute ([#1361](../../issues/1361)) ([`8781a83`](../../commit/8781a83db072476ce87de6f29116fb336b86a15d))

Closes [#1361](../../issues/1361)


- Allow small future clock-skew tolerance in freshness check ([#1358](../../issues/1358)) ([`8f1416b`](../../commit/8f1416be67c9ab85d5fcefc847b2a5700ce780c2))

Closes [#1358](../../issues/1358)


- Assert the v1 events response shape ([#1391](../../issues/1391)) ([`02d8abd`](../../commit/02d8abd7237d66450167252e44d2ab968d8b7623))

Closes [#1391](../../issues/1391)


- Enforce bet integrity constraints ([#1372](../../issues/1372)) ([`7e8eb55`](../../commit/7e8eb55c15b39a22ee36f2a1f832d487b9b24729))

Closes [#1372](../../issues/1372)


- Safely set rotated PostgreSQL passwords ([#1370](../../issues/1370)) ([`7957c2b`](../../commit/7957c2b0ba28e244157db68b1e844db956ee1f30))

Closes [#1370](../../issues/1370)


- Retain archived bets in leaderboard ranks ([#1365](../../issues/1365)) ([`4f41e8c`](../../commit/4f41e8cdab088ab6311cc54c40e3f502ccc01b37))

Closes [#1365](../../issues/1365)


- Archive only resolved market bets ([#1364](../../issues/1364)) ([`4c58958`](../../commit/4c58958f8edf9bcfccba4894e75b7a528294e915))

Closes [#1364](../../issues/1364)


- Add initial SQL schema migration ([#1363](../../issues/1363)) ([`9a152fb`](../../commit/9a152fb9526859f38ae4c77dbab3138ca2aad3ae))

Closes [#1363](../../issues/1363)


- Validate and serve SEP-1 metadata ([#1381](../../issues/1381)) ([`3a40a6d`](../../commit/3a40a6d8280464436825c5d461541b03cad8e292))

Closes [#1381](../../issues/1381)


- Gate and verify mainnet deployments ([#1380](../../issues/1380)) ([`0a3b745`](../../commit/0a3b745659df6378c9fd18ba9f4cf34f8f0e643a))

Closes [#1380](../../issues/1380)


- Run migrations before staging rollout ([#1379](../../issues/1379)) ([`92b672b`](../../commit/92b672b3660158adb1152660041172bb3e489352))

Closes [#1379](../../issues/1379)


- Add frontend security headers and health endpoint ([#1378](../../issues/1378)) ([`c79a366`](../../commit/c79a36689f61f2c619cd34a8e0ce28f4e8f2f787))

Closes [#1378](../../issues/1378)


- Persist monitoring data and mount alert rules ([#1377](../../issues/1377)) ([`1a119f0`](../../commit/1a119f0fa39ce44d2538e6fc9f8586f755149b3e))

Closes [#1377](../../issues/1377)


- Harden Kubernetes workload containers ([#1376](../../issues/1376)) ([`a8d90fc`](../../commit/a8d90fc3d6f0dde8afdb378663201f970c0855ad))

Closes [#1376](../../issues/1376)


- Use valid Kubernetes service and Stellar URLs ([#1374](../../issues/1374)) ([`fc209bc`](../../commit/fc209bc1d71ec9bd1070817c965cb4140139a3e3))

Closes [#1374](../../issues/1374)


- Support labelled Prometheus gauges ([#1389](../../issues/1389)) ([`5c3184e`](../../commit/5c3184ebc7eff5992afe52066155adcbdd7134ef))

Closes [#1389](../../issues/1389)


- Repair monitoring rules and operational gauges ([#1388](../../issues/1388)) ([`867fa68`](../../commit/867fa68e52a0a7d08b91547dcfb882a77ccebf29))

Closes [#1388](../../issues/1388)


- Validate environment configuration ([#1387](../../issues/1387)) ([`da8a0f5`](../../commit/da8a0f55c23bfa26b27a0805866c30e08e6558f4))

Closes [#1387](../../issues/1387)


- Account for base reserves and liabilities in walletMonitor.js ([`fac0976`](../../commit/fac097658d50f290855fcd59c23bdf70eae3fdea))

The previous approach compared raw nativeBalance.balance against minFloorXlm.
  On Stellar, two deductions reduce what can actually be spent:

    1. Minimum base reserve:
         (2 + subentry_count + num_sponsoring - num_sponsored) × 0.5 XLM
       Accounts with many subentries (trustlines, offers, signers) lock a
       significant amount, causing op_underfunded on bond transactions even
       when the monitor reported isLow: false.

    2. Selling liabilities:
       XLM committed to open DEX offers is unavailable for fee payments.

  Changes
  ───────
  - oracle/src/walletMonitor.js (new)
    • parseStroops(): converts Horizon 7-decimal strings to BigInt stroops,
      avoiding all floating-point rounding.
    • formatXlm(): formats stroop BigInts back to 7-decimal XLM strings.
    • computeMinReserveStroops(): implements the full Stellar reserve formula
      including num_sponsoring / num_sponsored (protocol 15).
    • findNativeBalance(): locates the native entry in account.balances.
    • checkHotWalletBalance({ address, minFloorXlm, fetchAccount,
        baseReserveStroops? }):
      — fetches the account via the injected fetchAccount function
      — computes reservedBalance = minReserve + sellingLiabilities
      — computes spendableBalance = total - reserved (clamped to 0)
      — returns { totalBalance, reservedBalance, spendableBalance,
                  minFloor, isLow }
      — accepts an optional baseReserveStroops override for private networks

  - oracle/test/walletMonitor.test.js (new)
    39 unit tests covering:
    • parseStroops: Horizon strings, padding, truncation, no-decimal, errors
    • formatXlm: round-trip, zero, negative, 1 stroop
    • computeMinReserveStroops: base formula, sponsoring, sponsored, edge cases
    • findNativeBalance: found, missing, non-array
    • checkHotWalletBalance: motivating case (55 XLM / 10 subentries / 20 XLM
      liabilities → 29 XLM spendable, isLow: true for floor=30), boundary
      (floor=29 → isLow: false), clamp, custom baseReserveStroops, BigInt
      drift test, error paths

  Closes [#1354](../../issues/1354)


- Verify checksums for PostgreSQL backups ([#1369](../../issues/1369)) ([`2cba179`](../../commit/2cba1795b94c8c7db6df6d149a17796d0c0a0fa1))

Closes [#1369](../../issues/1369)


- Normalize DLQ timestamps and retry state ([#1366](../../issues/1366)) ([`2b0aea0`](../../commit/2b0aea03f509548090694d34fc712cef77e15b18))

Closes [#1366](../../issues/1366)


- Cover the workspace in Makefile targets ([#1383](../../issues/1383)) ([`e52ac2b`](../../commit/e52ac2b73e36178d4bdea8d9c7fa2b92040ef269))

Closes [#1383](../../issues/1383)


- [#1335](../../issues/1335) fix(indexer): wire DLQ retry worker, drift detector, and reor ([`318e59f`](../../commit/318e59fb3e2c314100fdb0ce3e97b9d8ecf86d96))

Closes [#1335](../../issues/1335)


- [#1334](../../issues/1334) refactor(indexer): unify duplicate indexer/src/indexer.js, ev ([`be0864f`](../../commit/be0864f76c76c550c6fc868d380979e0a0ca62ec))

Closes [#1334](../../issues/1334)


- [#1329](../../issues/1329) fix(frontend): sync ReferralsPage with connected wallet addre ([`85759c9`](../../commit/85759c99ab4e58616bc66aef2e46e78e03b554bd))

Closes [#1329](../../issues/1329)


- [#1328](../../issues/1328) fix(frontend): replace hardcoded testnet Stellar Expert URLs ([`1be61fc`](../../commit/1be61fcdf828c1974753a863c5ba7f765cf81b0a))

Closes [#1328](../../issues/1328)


- [#1207](../../issues/1207) security: add input sanitization and length limits on market ([`2fc32ab`](../../commit/2fc32abbc58e9b76ba1774d0305908af7c8df3da))

Closes [#1207](../../issues/1207)


- [#1206](../../issues/1206) security: implement multi-signature admin key requirement for ([`785c5d9`](../../commit/785c5d9dd718db0a93a8422e96b49775ea4a577c))

Closes [#1206](../../issues/1206)


- [#1205](../../issues/1205) security: conduct formal invariant audit for contract balance ([`0dd6cd0`](../../commit/0dd6cd048c0b9f6b8f564d827760595b568481db))

Closes [#1205](../../issues/1205)


- [#1204](../../issues/1204) feat(monitoring): implement Discord/Slack webhook notificatio ([`db26774`](../../commit/db2677461869616c5026fc4bfd1b7fe8bc0f80cf))

Closes [#1204](../../issues/1204)


- [#1203](../../issues/1203) feat(monitoring): configure synthetic probe monitoring fronte ([`a0e5702`](../../commit/a0e5702b48142d6626df3fe41c729c61f166a08c))

Closes [#1203](../../issues/1203)


- [#1202](../../issues/1202) docs(monitoring): compile runbook index mapping each operatio ([`fe70c66`](../../commit/fe70c66e718dddbd20a9f0078e0a3a35d5ecad05))

Closes [#1202](../../issues/1202)


- [#1201](../../issues/1201) feat(monitoring): deploy public status page displaying networ ([`27a04ab`](../../commit/27a04ab3ca1ec8cd295c5fc9c4b67ee285176060))

Closes [#1201](../../issues/1201)


- [#1200](../../issues/1200) feat(monitoring): implement Grafana dashboards for pipeline h ([`40aea53`](../../commit/40aea5382a698a7eaeead0fbb59dff6d4ede5160))

Closes [#1200](../../issues/1200)


- [#818](../../issues/818) make database connection pool size configurable via DATABASE_POOL_SIZE ([`91ac58f`](../../commit/91ac58f14f1b1efa80b82caafc2992d092690d45))

- Harden staging deployment workflow ([`2e3ce9b`](../../commit/2e3ce9bc53f1ec9ed86a2fca572d6cdf549cce0a))

- Sanitize query params and validate sort fields ([#1153](../../issues/1153)) ([`3892704`](../../commit/38927049dba2c3f58f349c7d151299073473a614))

- Audit accessibility (a11y) landmarks, ARIA labels, and keyboard navigation ([`caae887`](../../commit/caae887e40c7c8ede4770bdd998f181b7d13434e))

- [#1211](../../issues/1211) test: develop end-to-end integration test covering complete l ([`fc2230d`](../../commit/fc2230d0d120303016e887d9d8db47521c43723d))

Closes [#1211](../../issues/1211)


- [#1210](../../issues/1210) security: implement replay attack defenses on off-chain oracl ([`6198aa2`](../../commit/6198aa2bfbb5933a1c4a54cc6a2fb402e1eed4be))

Closes [#1210](../../issues/1210)


- [#1209](../../issues/1209) security: add slippage protection for user bets placed during ([`45ebe10`](../../commit/45ebe100f8642849b0d76297722d57b6077b6c5c))

Closes [#1209](../../issues/1209)


- [#1208](../../issues/1208) security: implement CORS and security headers policy (CSP, HS ([`d72bfdb`](../../commit/d72bfdbed60657306a6d6a2ec370c198f18cb9ad))

Closes [#1208](../../issues/1208)


- [#1199](../../issues/1199) feat(monitoring): configure alert rules for stuck markets (>4 ([`62549f7`](../../commit/62549f7a7db787441e97b899176644effb92f7ff))

Closes [#1199](../../issues/1199)


- [#1198](../../issues/1198) feat(monitoring): configure alert rules for indexer stall (la ([`fc09158`](../../commit/fc091584fb90d48fc14ba44c179a33e1f6d919c7))

Closes [#1198](../../issues/1198)


- [#1197](../../issues/1197) feat(monitoring): set up Prometheus scraping configuration an ([`8c8abd0`](../../commit/8c8abd031664e9044d0ee47dcddc8ed20cddfc55))

Closes [#1197](../../issues/1197)


- [#1196](../../issues/1196) infra: implement automated secret rotation runbook and script ([`91ff0b1`](../../commit/91ff0b16670ab1eb115b676fd293e8db40c4371f))

Closes [#1196](../../issues/1196)


- Add full jitter backoff to Soroban RPC retries ([`fea638f`](../../commit/fea638fd26eea96d91de73c8a386130c74b9554c))

Closes [#938](../../issues/938)


- [#1010](../../issues/1010) ci: add PostgreSQL and Redis service containers for automated ([`8a75968`](../../commit/8a75968f5bab518935890dd1dd367f3b1f7df5f8))

Closes [#1010](../../issues/1010)


- [#1009](../../issues/1009) ci: expand GitHub Actions workflow matrix to test backend, in ([`088f040`](../../commit/088f040d4f953ac8450e88a1d2247f50017aa77b))

Closes [#1009](../../issues/1009)


- [#1008](../../issues/1008) fix(frontend): audit accessibility (a11y) landmarks, ARIA lab ([`6b04971`](../../commit/6b04971133b54b3cf253fa8fcf6172b57e26fcf3))

Closes [#1008](../../issues/1008)


- [#1006](../../issues/1006) perf(frontend): dynamic import heavy chart libraries to reduc ([`a8df3b3`](../../commit/a8df3b3f16df6ed735e8942904850cf42f6f890e))

Closes [#1006](../../issues/1006)


- [#1002](../../issues/1002) feat(frontend): support additional Stellar wallets including ([`1b13684`](../../commit/1b13684ec09124bfb3b5b949a430b2045d818d16))

Closes [#1002](../../issues/1002)


- [#1000](../../issues/1000) feat(frontend): implement graceful fallback from Backend API ([`b1ed360`](../../commit/b1ed36068cf0b08e82c77842a470ac75c683b906))

Closes [#1000](../../issues/1000)


- [#994](../../issues/994) feat(frontend): build public Dispute Detail page showing bond ([`6a63119`](../../commit/6a631190d689e18d2ac9537eb6c2d61e3aeb4b1b))

Closes [#994](../../issues/994)


- [#993](../../issues/993) feat(frontend): build Oracle Challenge modal with live countdo ([`10fc7b0`](../../commit/10fc7b0066d835100e2a19032c7df1cbd40ad97e))

Closes [#993](../../issues/993)


- Synthetic probe monitoring, webhook alert notifier, multisig admin, and oracle replay defenses ([`f3ca508`](../../commit/f3ca508b1c8c71b09d9c1c4c93edbe606372ecd3))

- Configure synthetic probe monitoring for frontend uptime and Soroban RPC health ([#1027](../../issues/1027))
  - Implement Discord/Slack webhook notification bot for high-severity alerts ([#1028](../../issues/1028))
  - Implement multi-signature admin key requirement for contract upgrade and fee withdrawal ([#1030](../../issues/1030))
  - Implement replay attack defenses on off-chain oracle signed payloads ([#1034](../../issues/1034))

  Closes [#1027](../../issues/1027)
  Closes [#1028](../../issues/1028)
  Closes [#1030](../../issues/1030)
  Closes [#1034](../../issues/1034)


- [#747](../../issues/747) `get_events()` must cap `limit` to prevent CPU exhaustion ([`58139bf`](../../commit/58139bfb29c0e0cddc1af6f34af9566a4ccb5a11))

Closes [#747](../../issues/747)


- [#746](../../issues/746) `submit_event()` must accept allowlisted hot-wallet indexers ([`144af0c`](../../commit/144af0c87f56dcc80e291836e80d99d55fa9dade))

Closes [#746](../../issues/746)


- [#745](../../issues/745) `init()` must be permanently irreversible after first call ([`2a64bb5`](../../commit/2a64bb5288d1b1f8dbf392bfa0e7d2915f991a28))

Closes [#745](../../issues/745)


- Add isMissingFunctionError helper to validateSep41.js ([`e0a4cda`](../../commit/e0a4cda6aed51532e91db95396a9ef85ab2dab92))

- isMissingFunctionError(err) is defined and exported, detecting
    fn_not_found, function not found, no such function, and invalid
    function error patterns.
  - validateSep41 correctly returns true for present functions.
  - Remove duplicate export of mapWithConcurrency that caused a
    SyntaxError (Duplicate export).
  - Fix duplicate import and unclosed describe/it blocks in
    validateSep41.test.js caused by a bad merge.

  Closes [#819](../../issues/819)


- Address explorer issues 748-751 ([`50aa764`](../../commit/50aa7648b300f7f8fba5fa42f6bd1b1704d04bdc))

- Address indexer issue checks ([`51a9735`](../../commit/51a9735f6018e370f7b8440eebe22e83b0c8f758))

- Address issues 756-759 ([`77f3094`](../../commit/77f309477c5ff8fe9579c06e3a4e9b9806a7908e))

- Refresh EventSeq TTL on submissions ([`6830264`](../../commit/68302648c121eccb97244ce9a129ebbe64dfebf7))

- Add paginated wallet events endpoint ([`d6bfa5d`](../../commit/d6bfa5d135494cda54e16c0044ca5463a2fd9d16))

- Ensure sac_asset column exists ([`355c698`](../../commit/355c698e5db8e17a3162627291835d7ce9e4c0ee))

- Use GIN index for wallet event queries ([`df010b2`](../../commit/df010b2a97a13e7f6053c8bd84d13fa06e972398))

- Resolve false instead of leaving holes in mapWithConcurrency ([`29d7bb6`](../../commit/29d7bb639d5d3c6270c691c9f658a4a1f4696b7c))

A throwing mapper left its slot in the results array empty, creating a hole.
  Array.prototype.every skips holes entirely, so a mapper failure was silently
  reported as compliance.

  - mapWithConcurrency now catches mapper errors and resolves results[i] = false
  - validateSep41 consumes the returned values instead of mutating a closure,
    so the error path is actually exercised and results is always dense
  - tests: throwing mapper yields all-false, no holes, and a failing check
    forces { compliant: false }


- [#865](../../issues/865) Add `WalletPage` document title update on address change ([`8081bc4`](../../commit/8081bc4f11fb84836f91a90d00076c0322885aae))

Closes [#865](../../issues/865)


- [#864](../../issues/864) Add `EventPage` with full decoded event detail view ([`cd157e4`](../../commit/cd157e46a1ba2e6130cdb08fa0ded1cd14297c53))

Closes [#864](../../issues/864)


- [#863](../../issues/863) Implement `GET /api/events` full-text search with `q` paramete ([`494189c`](../../commit/494189c376665b99ad79c78d25f2c429edc1bd17))

Closes [#863](../../issues/863)


- [#862](../../issues/862) Add `fuzz` targets for Rust contract input validation ([`24a333b`](../../commit/24a333bc35a0b2b7d3ba984f773125a367dc712c))

Closes [#862](../../issues/862)


- [#853](../../issues/853) Fix `transfer` description to read amount from event data, not ([`a76eb7e`](../../commit/a76eb7e0b47eca0aee194ef01427f033e6af9529))

Closes [#853](../../issues/853)


- [#852](../../issues/852) Add `extractAddresses` to collect wallet addresses from events ([`28bb226`](../../commit/28bb2260a33ab87604cb7db7e1145f09d6c47310))

Closes [#852](../../issues/852)


- [#851](../../issues/851) Add `isValidStellarAddress` guard to `GET /api/wallet/:address ([`1a795f4`](../../commit/1a795f423dfc4267f1a0126cca27503941ab1a45))

Closes [#851](../../issues/851)


- [#850](../../issues/850) Implement `transfer_admin` requiring both parties to sign ([`eba71ae`](../../commit/eba71ae853474c2618ee3ea99df6e24128e55845))

Closes [#850](../../issues/850)


- [#849](../../issues/849) Add `stellar.toml` SEP-1 compliant network info file ([`5a6063c`](../../commit/5a6063c8d9d039e44b34990614b011efd5ef250e))

Closes [#849](../../issues/849)


- [#848](../../issues/848) Add `GET /api/contracts/:id/events` paginated event history fo ([`40970be`](../../commit/40970be98f70be1e7bd0d322579f05edcc55cf93))

Closes [#848](../../issues/848)


- [#847](../../issues/847) Add automated PostgreSQL backup strategy with `pg_dump` ([`10a6843`](../../commit/10a684329b50fa66277fab268b550e050270b3cf))

Closes [#847](../../issues/847)


- [#846](../../issues/846) Add CI workflow for React frontend build and tests ([`7241d26`](../../commit/7241d266484372215a436d63011bf92226971ef6))

Closes [#846](../../issues/846)


- [#869](../../issues/869) Wrap all async Express handlers with asyncHandler ([`4e5f039`](../../commit/4e5f0393a934bbb58657225c0076a03ba0ec16de))

Closes [#869](../../issues/869)


- [#868](../../issues/868) Rename Update button to Update metadata with confirmation dial ([`968c0de`](../../commit/968c0de1e2017be7cf424e7befaee1ce5da49ac6))

Closes [#868](../../issues/868)


- [#867](../../issues/867) Add centralised Express error-handling middleware ([`1cd8ede`](../../commit/1cd8edef94c2fd66543fe927b51db67b50bce687))

Closes [#867](../../issues/867)


- [#866](../../issues/866) Add `mobile-responsive` CSS for frontend at Tranche 3 launch ([`a29f31e`](../../commit/a29f31e3987a2fb343a14d7e4491661758f5be82))

Closes [#866](../../issues/866)


- [#845](../../issues/845) Add CI workflow for Node.js indexer tests ([`d5c3841`](../../commit/d5c384184e7774ea16546858add803e58dc2f0e2))

Closes [#845](../../issues/845)


- [#844](../../issues/844) Add CI workflow for Rust contract tests ([`eeacd4f`](../../commit/eeacd4f311aede56c7b58a5c1891f78d9341cad6))

Closes [#844](../../issues/844)


- [#843](../../issues/843) Implement `LRU cache eviction` on `update` event from indexer ([`2c0541c`](../../commit/2c0541cfcb609c0378e9f15aef7557d3fd9afff8))

Closes [#843](../../issues/843)


- [#842](../../issues/842) Add developer documentation for ABI registration ([`dd315cf`](../../commit/dd315cfaa3542a16c3c470975ef1da0b90c45f61))

Closes [#842](../../issues/842)


- [#841](../../issues/841) Add `CONTRIBUTING.md` with PR and issue guidelines ([`ca8891f`](../../commit/ca8891f386adb68d30b9b04822a9af90b8f66254))

Closes [#841](../../issues/841)


- [#840](../../issues/840) Add Kubernetes deployment manifests ([`0ee0d54`](../../commit/0ee0d5425c2d8c45235c6605a5f7771423041c58))

Closes [#840](../../issues/840)


- [#839](../../issues/839) Add `docker-compose.yml` for local development ([`1f200c0`](../../commit/1f200c0659d7008100a1d8b614c34bec057d1f80))

Closes [#839](../../issues/839)


- [#838](../../issues/838) Add `ContractsPage` to list all registered contracts ([`e3e401b`](../../commit/e3e401b11d35d85a6ed67976aa964aa8826caf34))

Closes [#838](../../issues/838)


- [#861](../../issues/861) Add `eslint.config.js` and `.prettierrc` to indexer for code c ([`4991adb`](../../commit/4991adb4ac23b82a4c418951937c522b939aa1a1))

Closes [#861](../../issues/861)


- [#860](../../issues/860) Add `ContractList` to track all registered contract IDs on-cha ([`b4aa8b8`](../../commit/b4aa8b83d0a8382590a1c7a1a41ea765ecade7b7))

Closes [#860](../../issues/860)


- [#859](../../issues/859) Add `SECURITY.md` with admin transfer and emergency recovery p ([`4ba4fb7`](../../commit/4ba4fb7128ca1265d563c9d293799897af213d2a))

Closes [#859](../../issues/859)


- [#858](../../issues/858) Add `migrate` target to `Makefile` ([`b1ac0fd`](../../commit/b1ac0fdb37bf6e16cf0c5ef50f5ec7b9d7ede288))

Closes [#858](../../issues/858)


- [#837](../../issues/837) Add `GET /api/stats` endpoint for aggregate counts ([`ce54a0e`](../../commit/ce54a0ed5cce84648c13ddbd4640b9d29743dfa2))

Closes [#837](../../issues/837)


- [#836](../../issues/836) Add advisory lock to `db.init()` migrations to prevent concurr ([`ed89c74`](../../commit/ed89c7450f72b47589cc8e211c000e9d31d774cb))

Closes [#836](../../issues/836)


- [#835](../../issues/835) Remove duplicate `export function startApi` declaration from ` ([`713d2bd`](../../commit/713d2bdfdceda49bc82a6a4f3a456444a9c3419e))

Closes [#835](../../issues/835)


- [#834](../../issues/834) `validateContractPayload` must be defined in `api.js` ([`029d6c3`](../../commit/029d6c3fad47712dd9be3aa707a57b2aad880dca))

Closes [#834](../../issues/834)


- [#857](../../issues/857) Add `LAG_ALERT_THRESHOLD_S` env var to override health alert t ([`65f7274`](../../commit/65f7274fa0526d8b16ce92df954231e695d8bf59))

Closes [#857](../../issues/857)


- [#856](../../issues/856) Add `EventTable` empty state with custom message and subtitle ([`bf8b9bb`](../../commit/bf8b9bbe13c14cc2b66f0878a842e00f7bb98237))

Closes [#856](../../issues/856)


- [#855](../../issues/855) Add `NOT_REGISTERED_TTL_MS` short-cache for negative ABI looku ([`a8c99e1`](../../commit/a8c99e146ff5bc04b1f63faabbe80b1e3db234f3))

Closes [#855](../../issues/855)


- [#854](../../issues/854) Cap `getEvents` limit at `MAX_PAGE (200)` in the database laye ([`1d6d32f`](../../commit/1d6d32f3cadb22a2a02ffe6ddb3c2eb5a8eb8597))

Closes [#854](../../issues/854)


- [#833](../../issues/833) Register StellarSwap, Blend, and Phoenix ABI fixtures on start ([`e0ff17e`](../../commit/e0ff17e96b7457fae0c2abcba1c4217f87c6916c))

Closes [#833](../../issues/833)


- [#832](../../issues/832) Add `swap` case to `buildDescription()` ([`aaeee9a`](../../commit/aaeee9a67d50a44b6a0b869bf1adc241424c1f3f))

Closes [#832](../../issues/832)


- [#831](../../issues/831) Add `stake` and `unstake` cases to `buildDescription()` ([`3112846`](../../commit/3112846cb96f20ee3e588d2c9383ee4409de49b2))

Closes [#831](../../issues/831)


- [#830](../../issues/830) Add `approve` case to `buildDescription()` ([`9de8a62`](../../commit/9de8a628f7b9782057c4902a0ff96e9bb79e099e))

Closes [#830](../../issues/830)


- Use npm install instead of npm ci for frontend ([`d861fa5`](../../commit/d861fa5e74f0747a510b5bafaa4f363296cfac61))

vitest@4.1.11 bundles its own vite which requires esbuild ^0.27.0||^0.28.0,
  while the outer vite@5.3.1 requires esbuild ^0.21.3. These ranges don't
  overlap so Linux npm resolves them into separate nested installs, producing
  platform-specific lock file entries that a macOS-generated lock file omits.

  Switching to npm install lets the resolver handle this correctly on each
  platform without requiring a Linux-generated lock file in the repo


- Regenerate frontend package-lock.json and pin node-version to 20.x ([`3f5f440`](../../commit/3f5f440429f26c8f972d1b2eb56d6e475af5c264))

The frontend CI was failing with 'npm ci can only install packages when
  package.json and package-lock.json are in sync' because package-lock.json
  was missing esbuild@0.28.2 and all its platform-specific packages.

  Regenerate package-lock.json by running npm install fresh. Also add npm
  cache configuration (cache: 'npm') and pin node-version to '20.x' (string
  form) so setup-node resolves the latest Node 20 patch rather than the
  bare integer which can be ambiguous on newer runners


- Resolve issues [#784](../../issues/784), [#785](../../issues/785), [#786](../../issues/786), [#787](../../issues/787) ([`5ac5e5a`](../../commit/5ac5e5a6dd9dfa83ea6d4bf7d2d5e243502a6a22))

[#787](../../issues/787) — db.getContracts() LIMIT/OFFSET parameter indexing
  - Replace fragile $${params.length+1}/+2 arithmetic with explicit push
    into selectParams so $N indices are always correct regardless of how
    many WHERE conditions precede LIMIT/OFFSET.
  - Add regression test in db.test.js asserting $1/$2/$3 positions when
    q, page, and limit are all provided.
  - Add route-level regression test in api.contracts.test.js confirming
    GET /api/contracts?q=swap&page=2&limit=10 forwards all three opts.

  [#786](../../issues/786) — Full-text search index on events.description
  - Migration 5 (already present) adds description_tsv TSVECTOR GENERATED
    ALWAYS AS (to_tsvector('english', description)) STORED and GIN index
    idx_events_description_tsv.
  - getEvents() now branches on isWordSafe (/^[\w\s]+$/) to use
    description_tsv @@ plainto_tsquery('english', $N) for plain-word
    queries (index scan) and falls back to ILIKE for special-char queries.
  - Fixes the four pre-existing failing tests in db.test.js ([#321](../../issues/321) block).

  [#785](../../issues/785) — Validate POST /api/contracts payload before upsert
  - Define and export validateContractPayload() in api.js: id required
    non-empty string, name required non-empty string, functions optional
    but must be array when present. Returns null for valid payloads.
  - Add api.contracts.post.test.js with 13 unit tests for the helper and
    9 HTTP integration tests covering all acceptance criteria (400 for
    missing id/name, 400 for non-array functions, 201 for valid payload).

  [#784](../../issues/784) — sourceAccountNotFound retry in sep41Metadata simulation
  - Add SourceAccountNotFoundError sentinel class; simulateCall throws it
    instead of recursing when seq=0 and the RPC reports account missing.
  - fetchTokenMetadata calls name sequentially first; on catch retries
    name with seq=1 and returns partial defaults for symbol/decimals
    (exactly 2 simulate calls, no cascading retries).
  - OPERATIONAL_ACCOUNT env var overrides dummy source; warning already
    logged on non-testnet fallback.
  - Fix IDS pool exhaustion in sep41Metadata.test.js (6 → 16 entries).

  Additional CI fixes (pre-existing failures):
  - decoder.js: add buildDescription handlers for supply, borrow, repay,
    liquidate, deposit, withdraw.
  - decoder.test.js: declare C14–C20; move approve to C19 and
    transfer_from to C20 to eliminate LRU cache collisions.
  - api.js: implement GET /api/events/:seq/raw route (was tested but
    missing); registered before /:seq to prevent route shadowing.


- Address issues 768, 770, 771, 772 ([`4e054d0`](../../commit/4e054d036c69101d9d019fed8d93c7f11d46ffc2))

- Harden SAC parsing and signed SCVal decoding ([`ee19d80`](../../commit/ee19d806125d9177d51541bcc721dcefb8c56cc5))

- React keys, search query, and debounce in EventTable and Home ([`b3be6a2`](../../commit/b3be6a2cc8b51288676a183ef53944eafffeea16))

- EventTable.tsx ([#303](../../issues/303)): wrap each event pair in <React.Fragment key={ev.seq}>
    so React uses a stable identity; remove inline key props from individual <tr>
    elements that caused the key to be placed on the wrong node
  - Home.tsx ([#302](../../issues/302)): introduce debouncedSearchQuery (useEffect + 300 ms setTimeout)
    and use it in the useQuery key and api.events() call; debounce clears on unmount
  - Home.tsx ([#301](../../issues/301)): use debouncedSearchQuery in queryKey and pass it as the q
    param to api.events() so description search actually filters results
  - Home.tsx: fix undefined references useCustom → customFn and activeFn → effectiveFn

  Closes [#301](../../issues/301), [#302](../../issues/302), [#303](../../issues/303)


- Add stake/unstake cases to buildDescription() ([#306](../../issues/306)) ([`7f5d0c3`](../../commit/7f5d0c3b80fd696d59ecb73b8f136681391a2ae8))

- Add case 'stake': produces 'Address <addr> staked <amount> <token> on <contract>'
  - Add case 'unstake': produces 'Address <addr> unstaked <amount> <token> on <contract>'
  - Extend test constants from C13 to C17 (C14–C16 were referenced but undeclared)
  - Fix C13 ID collision: approve test keeps C13; stake test reassigned to C17

  blend-abi.json already contained stake/unstake entries — no fixture change needed.
  ContractPage.tsx already had !metaLoading in the events query enabled condition
  ([#305](../../issues/305)) — no frontend change needed.

  Closes [#305](../../issues/305)
  Closes [#306](../../issues/306)


- Validate POST /api/contracts payload before upsert ([`cf7909a`](../../commit/cf7909a22aa84fc64dd6b2dced6998f9ad7e6b3e))

Return a clean 400 for missing/invalid id, name, or functions instead
  of letting malformed input hit the database and surface an obscure
  PostgreSQL error. Also fixes a duplicate `startApi` declaration that
  broke module import.

  Fixes [#311](../../issues/311)


- Add Go to Home link and catch-all route for 404 page ([`1ea01b8`](../../commit/1ea01b81ba36c070f63221bb64949d0e25e0e907))

- Add path="*" route to render NotFound component
  - Update NotFound page with Go to Home link
  - Add text suggesting user check the URL
  - Ensure page has h1 heading

  Closes [#338](../../issues/338)
  Closes [#339](../../issues/339)


- Replace fragile LIKE '{%' JSON heuristic in get24hVolume ([`e5a35d7`](../../commit/e5a35d75aea2f5f8c7a3995bb32487c4757eff79))

The LIKE pattern rejected valid JSON objects with leading whitespace
  and didn't reliably exclude non-object JSON (arrays, strings) before
  the ::jsonb cast. Match on the first non-whitespace character instead.

  Fixes [#308](../../issues/308)


- Make mapper errors resolve instead of leaving holes ([`a2d03d2`](../../commit/a2d03d2065bd064f13df0b1b764fcf501aa867cc))

In mapWithConcurrency, an unhandled error thrown by the mapper could leave a
  worker's slot in results undefined, so the caller's
  Object.values(results).every(Boolean) check could report an inconsistent
  compliance result. Catch mapper errors and treat the item as non-compliant
  (false) so every slot always resolves to a boolean.

  Closes [#391](../../issues/391), [#390](../../issues/390), [#387](../../issues/387), [#385](../../issues/385)


- Re-check contracts registered after negative cache ([`31fe674`](../../commit/31fe674a99901be8dda56190f249d588a1d96138))

The contract-metadata LRU cache stored a null ("not registered") result for
  the full 60s ABI TTL. If a contract was registered in the DB during that
  window, subsequent events kept using generic descriptions instead of the newly
  registered ABI.

  Distinguish "not registered" from "not yet checked": a null lookup is cached
  with a short, dedicated TTL so a contract registered mid-window is re-discovered
  promptly, while registered ABIs keep the full 60s cache.

  Closes [#355](../../issues/355), [#348](../../issues/348), [#334](../../issues/334), [#330](../../issues/330)


- Reset ErrorBoundary on route navigation ([`a950381`](../../commit/a950381345badb992911fc28f8b912865c81a356))

- Accept resetKey prop in ErrorBoundary and reset error state when resetKey changes
  - Pass location.pathname as resetKey from App.tsx via useLocation
  - Add tests covering reset on navigation and error state persistence on the same route

  Closes [#335](../../issues/335)


- Resolve issues [#312](../../issues/312), [#314](../../issues/314), [#320](../../issues/320), [#321](../../issues/321) ([`0f0e927`](../../commit/0f0e92749399663e75781297d2efb08cceb78ff2))

[#312](../../issues/312) — GET /api/contracts + db.getContracts()
  - db.getContracts({ q, page, limit }) was already implemented; add route-
    level tests for GET /api/contracts confirming pagination shape, page/
    limit/q forwarding, and response fields
  - Fix duplicate 'export function startApi' in api.js: rename the app-
    builder to createApp() (already expected by existing tests), and make
    startApi() call createApp() then listen — eliminates the dead second
    declaration and the missing createApp reference
  - Remove unused LRUCache import from api.js

  [#314](../../issues/314) — Rust: canonical event_seq + validate_meta
  - lib.rs already carries exactly one event_seq (panics NotInitialized)
    and one validate_meta; both have clear doc-comments explaining their
    panic semantics — no code change needed, confirmed by grep

  [#320](../../issues/320) — sac.js: log invalid SAC_ASSETS JSON
  - Replace the silent catch comment with:
      console.error('[sac] SAC_ASSETS is not valid JSON:', err.message)
    so operators see a diagnostic in production logs instead of silent
    asset-decoding failures
  - Add two new tests in sac.test.js verifying the error is logged and
    that err.message is appended

  [#321](../../issues/321) — full-text search on events.description
  - Add migration id 5: ALTER TABLE events ADD COLUMN description_tsv
    TSVECTOR GENERATED ALWAYS AS (to_tsvector('english', description))
    STORED + GIN index idx_events_description_tsv
  - Update getEvents() to use plainto_tsquery('english', q) @@ description_tsv
    when the query contains only word-safe characters; fall back to ILIKE
    for queries with special characters (e.g. &, /, +) that to_tsquery
    cannot parse — keeps O(log n) search in the common case
  - Add four tests confirming tsquery path, ILIKE fallback, and correct
    param shapes

  Closes [#312](../../issues/312), [#314](../../issues/314), [#320](../../issues/320), [#321](../../issues/321)


- Align pagination, add metaLoading guard, and add stake/unstake/deposit/withdraw decoders ([`2815a0d`](../../commit/2815a0df16de3df606d05d93f59c37d00b94c7ff))

- fix([#304](../../issues/304)): remove events.length < limit guard from WalletPage Next
    button; use page * limit >= total only, consistent with Home.tsx.
    Prevents premature disabling when the last page is exactly full
    (total % limit === 0).

  - fix([#305](../../issues/305)): add !metaLoading to ContractPage events query enabled
    condition (!!id && !metaLoading && !!meta). Prevents a dangling
    request firing during the loading window before meta settles to null
    for an unregistered contract ID.

  - fix([#306](../../issues/306)): add case 'stake' and case 'unstake' to buildDescription()
    in decoder.js. Staking events on Blend and similar DeFi protocols now
    produce human-readable output instead of falling through to
    genericDescription(). Unit tests added.

  - fix([#307](../../issues/307)): add case 'deposit' and case 'withdraw' to buildDescription()
    in decoder.js. Deposit/withdraw events on Blend and Phoenix now produce
    sentences like 'Address GA… deposited 1000 USDC into Blend'. Unit
    tests added. blend-abi.json fixture updated with stake, unstake, and
    deposit function entries.

  Closes [#304](../../issues/304), [#305](../../issues/305), [#306](../../issues/306), [#307](../../issues/307)


- Migration lock never released on ROLLBACK; remove latestLedger duplicate from /health ([`afd8560`](../../commit/afd856048533bd6479ff41af3dfea45fd80f8669))

- db.js: wrap pg_advisory_unlock in its own try/catch so a connection
    drop during ROLLBACK does not prevent the unlock attempt. A failed
    unlock is logged with console.error rather than propagating an
    exception, preserving normal startup behaviour.

  - api.js: remove the legacy latestLedger field from all /health response
    bodies (error, degraded, ok) and from /ready. last_ledger is the
    documented canonical field; the duplicate was causing consumer
    confusion and risked silent breakage if the field were ever removed.
    Also removed a stray duplicate export function startApi stub that
    referenced a non-existent createApp helper and was causing a syntax
    error that blocked api.test.js from loading.

  Closes [#325](../../issues/325)
  Closes [#324](../../issues/324)


- Add address type guard to fmt() in decoder.js ([`7fe831b`](../../commit/7fe831b7a8c24cf4b10d849eb6c69e421d882f60))

- Restore function filter select dropdown in Home.tsx ([#350](../../issues/350)) ([`70382ae`](../../commit/70382aea6c5b22f67c9e5618317b07a234f62645))

- Add accessible aria-label prop to CopyButton ([`e8e173e`](../../commit/e8e173ea7e7021dfa3324c4caf92b32858014b27))

- Validate seq param in EventPage to prevent NaN API request ([`4a0f8cd`](../../commit/4a0f8cd5fd5ea8dcd5fa779af300356654bd5913))

If a user navigates to /event/abc, Number('abc') evaluates to NaN, which
  was being forwarded directly to GET /api/events/NaN causing a 400 error
  and a generic 'Event not found.' message with no explanation.


- Remove redundant ALTER TABLE sac_asset from migration [#1](../../issues/1) ([`6f8e502`](../../commit/6f8e50223ef5b1573d7ba79cbc40b63f20ac775d))

- Handle NULL event_addresses in getWalletEvents and backfill legacy rows ([`f1389a9`](../../commit/f1389a9360922f9b294e33e487c6895e50bdf0ce))

Closes [#340](../../issues/340)


- Read transfer amount from event data, not topic ([`cca26f5`](../../commit/cca26f51cf750174e537a9b33ad38b388b0d27a0))

- Cap getEvents limit at MAX_PAGE (200) ([`d7b664f`](../../commit/d7b664f97f3dcb00b9fafa2df239b54b05ac2008))

- Resolve issues [#368](../../issues/368), [#369](../../issues/369), [#370](../../issues/370), [#371](../../issues/371) ([`5bb3d82`](../../commit/5bb3d8232709de57da619097919841607a53fe28))

- [#368](../../issues/368): sanitiseArg now bypasses truncation for valid strkeys,
    raises MAX_ARG_DISPLAY_LEN to 128, and checks strkeys before
    isSensitive to avoid incorrect redaction.
  - [#369](../../issues/369): add GET /api/leaderboard?limit= endpoint with db.getLeaderboard,
    Cache-Control max-age=60, and db.test coverage.
  - [#370](../../issues/370): add init() warning and pool.query threading-model comments.
  - [#371](../../issues/371): add dark mode toggle to Nav.tsx, persist to localStorage,
    respect prefers-color-scheme, and add [data-theme="dark"] overrides


- Resolve issues 360-363 ([`902bfea`](../../commit/902bfea55fe526fea2f8ea77f9f6d5ddcda2af29))

[#360](../../issues/360): Fix getCursor to use parseInt with NaN guard and warning log for corrupted cursor values
  [#361](../../issues/361): Add DELETE /api/contracts/:id endpoint with API_ADMIN_KEY auth and db.deleteContractMeta
  [#362](../../issues/362): Log stack trace with method/path in error handler; export for testing
  [#363](../../issues/363): Add VITE_COMMIT_SHA/VITE_APP_VERSION footer for version traceability

  Closes [#360](../../issues/360)
  Closes [#361](../../issues/361)
  Closes [#362](../../issues/362)
  Closes [#363](../../issues/363)


- Resolve issues [#364](../../issues/364) [#365](../../issues/365) [#366](../../issues/366) [#367](../../issues/367) ([`f08630f`](../../commit/f08630ff089bbe57b8a63bab9f7d884dd732c46c))

- [#364](../../issues/364): Replace hardcoded localhost URLs in e2e tests with env vars
    (INDEXER_URL, FRONTEND_URL) and document in README
  - [#365](../../issues/365): Add dump file size validation to backup.sh (>512 bytes)
    and document in docs/backup.md
  - [#366](../../issues/366): Add NETWORK_PASSPHRASE validation on indexer startup
    against RPC network, with tests and README documentation
  - [#367](../../issues/367): Rename button to 'Update metadata', add confirmation
    dialog, and fix success message in ContractPage.tsx


- Recreate RPC client after 3 consecutive errors ([`aa37cb7`](../../commit/aa37cb7c1518a19fc9b7aa5dd02cdeea1e86f0fe))

Add error counting to the indexer main loop. After 3 consecutive RPC
  failures (threshold: RPC_ERROR_THRESHOLD), the SorobanRpc.Server instance
  is recreated to recover from potentially corrupted internal state. The
  error counter resets on both success and recreation.

  Closes [#421](../../issues/421)


- Resolve issues 356 through 359 ([`dd43d38`](../../commit/dd43d382db7ab4fb9f10d1575482f930a2f39487))

- Support card and table variants in Skeleton component to reduce CLS ([`051ab0d`](../../commit/051ab0d7ef7118c94d3d78f1c8fa595a561fbc8d))

Closes [#342](../../issues/342)


- Exclude /health and /ready probe endpoints from rate limiting ([`687dd6a`](../../commit/687dd6a315d091028dedf7a0e8e46ae79b6911d9))

- Show total event count and active filter summary in Home.tsx ([`c51eec8`](../../commit/c51eec80cb137918bcaf489fd16ed34f77acff6c))

- Make database connection pool size configurable via DATABASE_POOL_SIZE ([`a1cdc78`](../../commit/a1cdc7817ef370e85dc2eadcf3e5b687576eef1d))

- Enforce 1000ms minimum for POLL_MS ([`f3db06e`](../../commit/f3db06e2a4202a04756c668f14cb0437744f7a0b))

- Drop glob from node --test and add libudev-dev for soroban-cli ([`a2aa267`](../../commit/a2aa267698ef173a08117616ea65aabfcb1e868f))

- Fix indexer test glob, soroban-cli install, description limit guard, and update snapshots ([`590bf53`](../../commit/590bf5392a776f264f34bece7cab03fdbea26339))

- indexer/package.json: use single-quoted glob 'test/*.test.js' so node --test
    works on CI (the unquoted glob was shell-expanded before node saw it)
  - .github/workflows/ci.yml: install libdbus-1-dev and pkg-config before
    cargo install soroban-cli (required system deps on ubuntu-latest)
  - contracts/explorer/src/lib.rs: add MAX_DESCRIPTION_LEN guard in
    submit_event and fix two test helpers to use the setup!() macro
  - contracts/explorer/test_snapshots: regenerate all affected snapshots
    after the lib.rs changes (Admin key moved to persistent ledger entries)


- Use npm test in indexer job and add missing isMissingFunctionError ([`41fa9d6`](../../commit/41fa9d6786af3408d76621187d1631b08be35f3b))

Two related issues prevented the indexer CI job from passing:

  1. .github/workflows/ci.yml used `node --test test/` which fails because
     Node.js cannot load a directory as a module. The indexer package.json
     'test' script already has the correct invocation
     (`node --test test/**/*.test.js`), so the fix is to call `npm test`.

  2. indexer/src/validateSep41.js called `isMissingFunctionError()` on line 121
     but the function was never defined in the file. The missing function caused
     a ReferenceError that was silently swallowed by the catch block in
     validateSep41(), making every SEP-41 function check return false and
     causing the 'execution errors treated as present' test to fail.
     Fix: add the isMissingFunctionError() definition between isExecutionError()
     and isRateLimitError().

  After both fixes: 85 tests, 27 suites, 0 failures


- Add wasm-opt step to make build ([`29c1f1f`](../../commit/29c1f1f33bd31355110994aad385a8a0a8909858))

Add WASM size optimization using wasm-opt -Oz to the build target in Makefile.

  closes [#20](../../issues/20)


- Reorder submit_event publish-before-write and add auth tests ([`cf0a281`](../../commit/cf0a28156f84d8a642d3b6dc9266a67961744188))

Issue 1 (auth tests): Add three tests that call env.set_auths(&[]) to
  strip all authorisations and assert that transfer_admin, submit_event,
  and add_indexer all panic. Previously mock_all_auths() masked every
  require_auth() call, leaving auth logic completely untested.

  Issue 2 (publish order): Move env.events().publish() in submit_event to
  run before the persistent storage write. If the publish call ever fails,
  the transaction rolls back before the EventLog entry is written, keeping
  on-chain storage and the event stream in sync


- Add ParamKind enum and bump event log TTL on write/read ([`e812137`](../../commit/e812137adc06d285ded4c07db9ad6e9d1565f800))

Issue 1: Replace kind: Symbol with kind: ParamKind enum (Address, I128,
  U32, Symbol, Bytes, Bool, String) in ParamDef. Unknown ABI param kinds
  are now rejected at XDR deserialization before reaching contract logic.
  Add validate_meta and event_seq helpers (were referenced but undefined).
  Add missing Error::NotInitialized variant (referenced in get_admin).

  Issue 2: Call env.storage().persistent().extend_ttl() on EventLog entries
  in both submit_event (write) and get_event (read) using EVENT_TTL_MIN
  (30 days) and EVENT_TTL_MAX (365 days) to prevent silent eviction


- Pin soroban-sdk to exact version 21.7.7 for reproducible builds ([`5865047`](../../commit/5865047d0c3b4088db2b72dd3e882696311c6242))

- Pin soroban-sdk to =21.7.7 in contracts/explorer/Cargo.toml
  - Update workspace Cargo.toml to match
  - Regenerate Cargo.lock to resolve ed25519-dalek compatibility
  - Use #[contracterror] for Error enum (required by soroban-sdk v21.7.7)
  - Remove unused imports Map and log

  Closes [#19](../../issues/19)


- Bound description length in submit_event ([`1a9f566`](../../commit/1a9f5668d79eb5695af7ef6ccf6106e997d5db15))

An admin or a compromised allowlisted indexer key could submit an
  arbitrarily large description string (e.g. 64 KB) per event, inflating
  the persistent-storage rent every user pays. Cap it at
  MAX_DESCRIPTION_LEN (512 bytes) and panic with Error::InvalidInput when
  exceeded, mirroring the existing raw_data size guard


- Pin soroban-sdk to exact version 21.7.7 for reproducible builds ([`3e1e59d`](../../commit/3e1e59d5dc06771e0820eabce39f03bdc08921b8))

- Harden init, add indexer allowlist, cap paging, emit update event ([`8bbe4cc`](../../commit/8bbe4cc83c34cbd85d4b04bb86e8547fcf38b3e5))

Closes [#1](../../issues/1), [#2](../../issues/2), [#3](../../issues/3), [#4](../../issues/4).

  [#1](../../issues/1) init() could be replayed if the instance entry expired. The Admin guard
  now lives in persistent storage, and every mutating entry point calls
  bump_ttl() so an active contract never lets its state lapse.

  [#2](../../issues/2) submit_event() only accepted the single admin address, forcing the
  indexer hot wallet to hold the cold admin key. Adds a persistent
  IndexerAllowlist (Vec<Address>, capped at MAX_INDEXERS = 20) with
  add_indexer/remove_indexer admin functions plus get_indexers/is_indexer
  readers; submit_event now accepts the admin or any allowlisted address.

  [#3](../../issues/3) get_events() accepted a raw u32 limit and would iterate until the host
  ran out of CPU instructions. Rejects limit > MAX_PAGE (200) with
  Error::LimitExceeded, and the end-offset computation is now saturating.

  [#4](../../issues/4) update_contract() was silent, so the indexer could not invalidate its
  ABI cache without polling. It now publishes ("update", contract_id) ->
  meta.name, mirroring register_contract.

  Two pre-existing build breakages had to be fixed for any of this to
  compile or run in CI:
  - Error was declared #[contracttype] rather than #[contracterror], so
    every panic_with_error! failed to typecheck and the crate did not build.
  - Cargo.lock resolved soroban-env-host 21.2.1 against ed25519-dalek 3.0.0,
    which it does not support; pinned back to 2.2.0.

  13 unit tests pass, including a regression test for [#1](../../issues/1) that fails against
  the old instance-storage implementation


- Add database backup strategy ([#106](../../issues/106)) ([`ecd0c8f`](../../commit/ecd0c8f9b30750147e55230e550aca6dd412daf0))

- Add scripts/backup.sh using pg_dump with configurable env vars
  - Document cron job: 0 2 * * * backup.sh >> /var/log/backup.log 2>&1
  - Document restore procedure in README.md
  - Document cloud deployment backups (RDS, Cloud SQL, Supabase, Neon)
  - Update ROADMAP Tranche 3 deliverable 3.2 to reflect implementation
  - Add PR_DESCRIPTION.md with detailed description closing [#106](../../issues/106)

  closes [#106](../../issues/106)


- Log malformed SAC_ASSETS entries and startup asset count ([`c88a102`](../../commit/c88a10289345f382fee9a7c81a5438698fcbffb5))

- Resolve frontend CI failures ([`3f89ce9`](../../commit/3f89ce9d7c66e2ab70f5ffcf8c3e8ec63053c05e))

- Add skipLibCheck and vite/client types to tsconfig.json
  - Replace process.env with import.meta.env.DEV in ErrorBoundary
  - Add distinctFunctions endpoint to API client and server
  - Add getDistinctFunctions query to database module


- Remove unused xdr and StrKey imports ([#30](../../issues/30)) ([`562ca48`](../../commit/562ca484aa0af97ece6b1570db9a0821a9b08808))

Only scValToNative is used in decoder.js. The xdr and StrKey named
  imports were present in an earlier version but are no longer referenced.
  Removing dead imports reduces the module's dependency surface and makes
  it clear what the module actually relies on.

  Closes [#30](../../issues/30)


- Handle BigInt in JSON.stringify for raw_data ([`10708cd`](../../commit/10708cd79455d3b74f75b7f9daef07840821e69a))

scValToNative returns BigInt for i64/u64/i128/u128 values. Passing the
  decoded data directly to JSON.stringify() threw:
    TypeError: Do not know how to serialize a BigInt


- Redact sensitive args and truncate to 64 chars in genericDescription ([#29](../../issues/29)) ([`852cb12`](../../commit/852cb12ef7522bfc20e79275e5ef304014717d86))

- Add isSensitive() helper that flags:
    * 56-char G-prefixed strings that are not valid strkeys
    * Raw hex blobs of 64+ chars (32+ byte nonces/keys)
    * Base64 blobs of 44+ chars (32-byte secrets)
  - Add sanitiseArg() that redacts sensitive values with [REDACTED]
    and truncates any value > 64 chars to 'first…last' form
  - genericDescription now maps args through sanitiseArg instead of
    String(), preventing private data from leaking into PostgreSQL
    and the public API

  Closes [#29](../../issues/29)


- Reload SAC map on SIGHUP signal ([#34](../../issues/34)) ([`2640006`](../../commit/264000636ba52fdffae2ebffd1b344a2169bf229))

- Clamp scvI128/scvI256 bit-shifting to signed range ([#33](../../issues/33)) ([`8fe5111`](../../commit/8fe51110357b58c743084a5f97f78550e7651cbf))

- Resolve assigned issue fixes ([`34a1377`](../../commit/34a1377ba354aa5d72de57a3f095f9822e8462e1))

- Return readable strings for opaque ScVal variants ([`2b2dd69`](../../commit/2b2dd692d4b1d37f64ba6f4c5a18a139bf8512c1))

scvLedgerKeyContractInstance, scvLedgerKeyNonce, and scvContractInstance
  previously returned plain objects that serialised to [object Object] when
  coerced to string (e.g. in genericDescription).

  - scvLedgerKeyContractInstance → "<contract-instance>"
  - scvContractInstance          → "<contract-instance>"
  - scvLedgerKeyNonce            → "<nonce:{n}>" (preserves nonce value)

  Adds indexer/test/scval.test.js with 4 test cases covering all three
  variants and the join-into-description scenario


- Bound caller-supplied payloads, add get_admin, harden event counter ([`280bd83`](../../commit/280bd83d5e678d50c71cf91e4dbd15d51d4c5ffc))

- submit_event rejects raw_data larger than MAX_RAW_DATA_BYTES (4096) before
    touching storage, so a single call cannot bloat on-chain state ([#7](../../issues/7))
  - add get_admin() view so off-chain tooling can read the admin without
    guessing the DataKey encoding ([#10](../../issues/10))
  - event_count()/get_events() now read the sequence counter through a helper
    that panics with NotInitialized instead of collapsing a missing counter
    into a misleading 0 ([#11](../../issues/11))
  - register_contract()/update_contract() reject ABI metadata above
    MAX_FUNCTIONS (64) or MAX_PARAMS (32) per function ([#12](../../issues/12))

  Also fixes two pre-existing build blockers that made the crate impossible to
  compile or test: Error carried #[contracttype] instead of #[contracterror]
  (so panic_with_error! never type-checked), and the lockfile resolved
  ed25519-dalek to 3.0.0, which soroban-env-host (">=2.0.0") cannot build against


- Emit abi_cleared event and add get_events boundary tests ([`288c799`](../../commit/288c7992271017e3f113008f2b25f598da5a2328))

Issue [#16](../../issues/16): emit (abi_cleared, contract_id) event in update_contract
  when meta.functions is empty, so the indexer can log a warning
  instead of silently falling back to generic descriptions.

  Issue [#15](../../issues/15): add three parameterised get_events pagination boundary tests:
  - test_get_events_limit_zero_returns_empty  (from=0, limit=0)
  - test_get_events_from_equals_total_returns_empty (from=total, limit=10)
  - test_get_events_from_last_returns_one  (from=total-1, limit=100)


- Move EventSeq to persistent storage to prevent seq reset on TTL expiry ([`10dbbfc`](../../commit/10dbbfc05d7d8dfe6614a51d332436d2af032252))

Instance storage has a short TTL; if it expires, EventSeq would fall back
  to 0 via unwrap_or(0) and new events would silently overwrite existing ones
  in persistent storage starting from seq 0.

  Fix by storing EventSeq in persistent storage alongside EventLog entries,
  and calling extend_ttl on both EventSeq and each EventLog entry every time
  submit_event is called. Two TTL constants are introduced:
    - EVENTSEQ_TTL_THRESHOLD (17_280 ledgers ≈ 1 day)  — only bump when below
    - EVENTSEQ_TTL_BUMP      (518_400 ledgers ≈ 30 days) — target TTL

  Closes [#17](../../issues/17)


- Improve rpc and database resilience ([`76f1d37`](../../commit/76f1d37ba0c5947589f722cc5eabcfee315b66bc))

- Resolve assigned event API and DB issues ([`5d6f68d`](../../commit/5d6f68d79689f2efd244dc8e76531ff9c7cb9bf3))

- Resolve issues [#70](../../issues/70), [#71](../../issues/71), [#72](../../issues/72), and [#73](../../issues/73) in indexer service ([`0a97e3f`](../../commit/0a97e3f9c87f346c2f7087c1caf641a39a47245a))

Detailed Summary of Changes:

  1. Fix Express Async Route Error Handling ([#73](../../issues/73)):
  - Introduced an asyncHandler wrapper function in indexer/src/api.js to catch promise rejections in async route handlers and forward them to Express's next(err).
  - Added a centralized Express error-handling middleware to safely return 500 error responses and prevent process crashes.
  - Refactored all API route callbacks to use asyncHandler.

  2. Graceful Database Connection Pool Termination on Unhandled Rejections ([#72](../../issues/72)):
  - Registered process.on('unhandledRejection') in indexer/src/db.js to log errors and await pool.end() before process exit, preventing PostgreSQL connection leaks.
  - Added db.close() method for graceful shutdown.

  3. Persist and Query SAC Asset Codes in Events Table ([#71](../../issues/71)):
  - Added sac_asset TEXT column to events table in db.init() with migration support.
  - Updated db.upsertEvent() to persist sac_asset when Stellar Asset Contract (SAC) events are processed.

  4. Add Container Health and Readiness Probes ([#70](../../issues/70)):
  - Implemented db.ping() in indexer/src/db.js to verify database connectivity.
  - Enhanced GET /health endpoint to check database status, include latestLedger, and return HTTP 503 on database disconnection or indexer lag.
  - Added GET /ready endpoint for Kubernetes and Docker Compose readiness probes.

  Closes [#70](../../issues/70)
  Closes [#71](../../issues/71)
  Closes [#72](../../issues/72)
  Closes [#73](../../issues/73)


- Resolve issues [#69](../../issues/69), [#68](../../issues/68), [#67](../../issues/67), and [#66](../../issues/66) simultaneously ([`fbff2bc`](../../commit/fbff2bcd27f3fbe11b8d379348684b4691835407))

1. Issue [#69](../../issues/69) - Add pagination to getWalletEvents & WalletPage:
  - Updated db.getWalletEvents to accept page and limit parameters, query total event count, and fetch paginated results using LIMIT and OFFSET in SQL.
  - Updated GET /api/wallet/:address endpoint to pass query parameters (page and limit) to db.getWalletEvents and return a wrapper object containing { events, total, page, limit }.
  - Updated frontend api.ts and WalletPage.tsx to pass page parameter to api.wallet and render Prev/Next pagination UI controls.

  2. Issue [#68](../../issues/68) - Handle sourceAccountNotFound in sep41Metadata simulation:
  - Updated simulateCall in sep41Metadata.js to catch sourceAccountNotFound simulation errors when sequence is "0" and automatically retry simulation with sequence "1".
  - Added JSDoc documentation and environment variable fallback (process.env.OPERATIONAL_ACCOUNT) for the simulation dummy source account.

  3. Issue [#67](../../issues/67) - Implement express-rate-limit middleware on Express API:
  - Added express-rate-limit package dependency to indexer/package.json.
  - Configured and registered rateLimit middleware in indexer/src/api.js (windowMs: 60,000 ms, max: 100 requests) to protect all API endpoints against DoS attacks.

  4. Issue [#66](../../issues/66) - Validate seq parameter in GET /api/events/:seq:
  - Added validation for req.params.seq in GET /api/events/:seq to ensure it is a non-negative integer using parseInt and regex pattern matching.
  - Returned HTTP 400 with { error: "seq must be a non-negative integer" } when given invalid inputs like non-numeric strings or negative numbers.

  Closes [#69](../../issues/69)
  Closes [#68](../../issues/68)
  Closes [#67](../../issues/67)
  Closes [#66](../../issues/66)


- Resolve frontend issues [#90](../../issues/90) [#91](../../issues/91) [#92](../../issues/92) [#93](../../issues/93) ([`5da7959`](../../commit/5da79592839c0627076ad979a3c751add9bbf36c))

[#90](../../issues/90) - Add Skeleton component with shimmer animation; replace all plain
       'Loading…' text in Home, ContractPage, WalletPage, and EventPage
       with shaped placeholder rows that match the EventTable layout,
       eliminating layout shift on data load.

  [#91](../../issues/91) - Read API base URL from VITE_API_URL env variable with '/api'
       fallback so the frontend works on separate-origin deployments
       (e.g. CDN frontend + api.pero-j.io API) without CORS errors.
       Document VITE_API_URL in .env.example.

  [#92](../../issues/92) - Configure QueryClient with staleTime: 30_000 (30 s) to prevent
       stale event-feed data. Add registerContract to api.ts and wire
       useMutation + queryClient.invalidateQueries({ queryKey: ['contract', id] })
       in ContractPage so metadata updates are reflected immediately
       after a successful POST /api/contracts.

  [#93](../../issues/93) - Add created_at?: string to DecodedEvent interface. Display it
       in EventPage as a human-readable UTC timestamp using
       new Date(ev.created_at).toUTCString(), giving users a readable
       time alongside the raw ledger number


- Resolve issues [#118](../../issues/118)-[#121](../../issues/121) — health endpoint, transfer_admin, ABI fixtures, load test ([`2a1664e`](../../commit/2a1664e8dcbfdd90dfd52bebdb20dce3ccd8802b))

Issue [#118](../../issues/118) — Contract admin key management
  - Add transfer_admin(current_admin, new_admin) to ExplorerContract; both
    parties must authorize to prevent accidental lock-out
  - Add three unit tests: happy path, unauthorized caller
  - Add SECURITY.md documenting key-management best practices and
    emergency recovery procedure

  Issue [#119](../../issues/119) — Indexer lag monitoring (GET /health)
  - Export shared health state (lastIndexedAt, lastLedger, startedAt)
    from index.js and update it after each ledger batch
  - Add GET /health endpoint to api.js: returns lag_seconds, uptime_seconds,
    last_ledger, last_indexed_at; HTTP 200 healthy / 503 degraded
  - Alert threshold configurable via LAG_ALERT_THRESHOLD_S env var (default 30)
  - Document uptime monitor setup and example responses in README

  Issue [#120](../../issues/120) — ABI fixtures for Tranche 2 deliverable 2.5
  - Add indexer/fixtures/stellarswap-abi.json (swap, add/remove liquidity, get_price)
  - Add indexer/fixtures/blend-abi.json (supply, withdraw, borrow, repay, liquidate)
  - Add make seed-testnet target to register ABIs via POST /api/contracts

  Issue [#121](../../issues/121) — Load testing
  - Add tests/load/api_load_test.js (k6): 100 VUs × 60 s on GET /api/events
  - Separate health probe scenario samples lag_seconds every 10 s
  - Thresholds: p95 < 500 ms, p99 < 1 s, error rate < 1 %, lag < 30 s
  - Add make load-test target



### CI / CD

- Test the full Rust workspace ([#1373](../../issues/1373)) ([`300b41c`](../../commit/300b41c3c880300e5bf16f0d894ec3b1878c6444))

Closes [#1373](../../issues/1373)


- Validate infrastructure configuration ([#1385](../../issues/1385)) ([`16af3be`](../../commit/16af3be5c8e29ce741a81e2f5dc2b58d80c51a3d))

Closes [#1385](../../issues/1385)


- Verify Soroban WASM and staging deployments ([`676f1bd`](../../commit/676f1bd189e2d5193e634034298f6450500b01d3))

- Add cargo audit, npm audit, and dependabot vulnerability scanning ([`fe9d9c1`](../../commit/fe9d9c1174ed4e5537080b803c28984782c24bff))

- Fix frontend Node and lockfile ([`bbf0ec1`](../../commit/bbf0ec1ae4733eb5bde2275dbc0e60b3e50d558d))


### Documentation

- Auto-update CHANGELOG.md [skip ci] ([`22ec6aa`](../../commit/22ec6aa9066ddb1035f0dc1b1d69675c73429ae4))

- Auto-update CHANGELOG.md [skip ci] ([`ff51371`](../../commit/ff513719da7b940616fcf3c384aa7e00dcaf3e62))

- Auto-update CHANGELOG.md [skip ci] ([`2374207`](../../commit/2374207746275ef9b0367038308ab606a2ac0883))

- Auto-update CHANGELOG.md [skip ci] ([`2781abf`](../../commit/2781abf2e57080b3d443cbe949aaf541f2e1f3ee))

- Auto-update CHANGELOG.md [skip ci] ([`91c0711`](../../commit/91c0711e0bdca11bb2c22d93294727060d8e9665))

- Auto-update CHANGELOG.md [skip ci] ([`6152982`](../../commit/61529821a6b7ed6ece68c49e3326076f0dc3cd2f))

- Auto-update CHANGELOG.md [skip ci] ([`dfbd009`](../../commit/dfbd00900e6b33a3024b3eb2b4616f646aaefb81))

- Auto-update CHANGELOG.md [skip ci] ([`30bbaf7`](../../commit/30bbaf7c436533a57a2c525a5669b2463174e0e3))

- Auto-update CHANGELOG.md [skip ci] ([`49d249d`](../../commit/49d249d974e3fdafef29c3c922dc7c21d283fd61))

- Auto-update CHANGELOG.md [skip ci] ([`9d1ab83`](../../commit/9d1ab83bfa425fec130669be6711615d6ee53b15))

- Auto-update CHANGELOG.md [skip ci] ([`ae5e3af`](../../commit/ae5e3af3616e2f6204b0fdbe233ecd69a418d391))

- Auto-update CHANGELOG.md [skip ci] ([`d953254`](../../commit/d95325459f94672c9d9941406ac7a750167609c2))

- Auto-update CHANGELOG.md [skip ci] ([`1498800`](../../commit/14988004bfa894afc9dbcd906cc709cfa7b07d31))

- Auto-update CHANGELOG.md [skip ci] ([`190e72c`](../../commit/190e72c5cfa9dc1458d5776e197a8b4ce351372f))

- Auto-update CHANGELOG.md [skip ci] ([`0e781f3`](../../commit/0e781f3f5c5f306923ef08f14c7a6a56600c4904))

- Add oracle adapter contribution guidance ([`2861354`](../../commit/28613547112de02f8ad764c405b82e7a6db5d044))

- Auto-update CHANGELOG.md [skip ci] ([`5646f5f`](../../commit/5646f5fe76e62b4590b2fa1406eb99a850168a6c))

- Auto-update CHANGELOG.md [skip ci] ([`5dcbae8`](../../commit/5dcbae84f695ca0f81f4a178bb5e1164bc50c4fd))

- Auto-update CHANGELOG.md [skip ci] ([`5a4f352`](../../commit/5a4f3520bcb101435f6109324e2eebed341e5413))

- Auto-update CHANGELOG.md [skip ci] ([`34a0161`](../../commit/34a01615d55ba059faa8d50129dded2d81d78794))

- Auto-update CHANGELOG.md [skip ci] ([`d6bf889`](../../commit/d6bf88923f4621c02a6a195496c6ed883ca5d329))

- Auto-update CHANGELOG.md [skip ci] ([`f0df2e5`](../../commit/f0df2e57484a7099b2f969edb7afad5e702f3352))

- Auto-update CHANGELOG.md [skip ci] ([`f99a2b6`](../../commit/f99a2b698f25598f3ffdfff68cc83766cb0f1620))

- Auto-update CHANGELOG.md [skip ci] ([`2bc7b53`](../../commit/2bc7b53ba86e7a7a1689439ced05caeb2adc9ccd))

- Auto-update CHANGELOG.md [skip ci] ([`ed7d5eb`](../../commit/ed7d5eb1acb88489d0caa551092eb4c7f8d31a6a))

- Auto-update CHANGELOG.md [skip ci] ([`51c9ea9`](../../commit/51c9ea909d970ba93b679ed130f120fb3ce1e791))

- Auto-update CHANGELOG.md [skip ci] ([`5da0500`](../../commit/5da0500e4fbefcdcdc1f5af438e48de33e977fe9))

- Auto-update CHANGELOG.md [skip ci] ([`e961884`](../../commit/e961884682d6e601f7e4365e2cae4feec2b24d6e))

- Auto-update CHANGELOG.md [skip ci] ([`2e59e2f`](../../commit/2e59e2f71087c21529d846c43cf05ee746c2f35b))

- Auto-update CHANGELOG.md [skip ci] ([`daacb20`](../../commit/daacb20a918ca206e9e74b387d275ba2f19774a1))

- Auto-update CHANGELOG.md [skip ci] ([`5155d20`](../../commit/5155d20843d9189b998e387cb872cdd0c69359cd))

- Auto-update CHANGELOG.md [skip ci] ([`8a1ca16`](../../commit/8a1ca1674f63774e8f4fe68d850b02a2ac52443d))

- Auto-update CHANGELOG.md [skip ci] ([`929b861`](../../commit/929b861dc02b95d098c4d7a240e499a7e9fbc75b))

- Auto-update CHANGELOG.md [skip ci] ([`e575b5c`](../../commit/e575b5c878e864b6ac88d2a32185a29455d77562))

- Auto-update CHANGELOG.md [skip ci] ([`11083b8`](../../commit/11083b87f0ced65e16117dbab660c72377439c46))

- Auto-update CHANGELOG.md [skip ci] ([`1e5329b`](../../commit/1e5329b2ee79ddffa8e30133c981157f4d7405c7))

- Auto-update CHANGELOG.md [skip ci] ([`77afe59`](../../commit/77afe59c7f07e0c1bf889c0612a7a87a0be88de0))

- Auto-update CHANGELOG.md [skip ci] ([`cefa0eb`](../../commit/cefa0eb1f0185f39434d791e73a7e0554c716e81))

- Document the optimistic oracle lifecycle ([`9c96675`](../../commit/9c96675b692de2388a9fbad431f57970c087aaf2))

Add state diagrams, bond formulas, challenge windows, council quorum,
  incentives and submitter/disputer examples, with an explicit record of
  what the in-tree contracts implement today.

  Closes [#1138](../../issues/1138)


- Auto-update CHANGELOG.md [skip ci] ([`d81fac0`](../../commit/d81fac05b25683ab807148b3d3f6f795c1e5048e))

- Auto-update CHANGELOG.md [skip ci] ([`5037c75`](../../commit/5037c7518a264b184e26164a6f92b45953fc2abc))

- Auto-update CHANGELOG.md [skip ci] ([`a64c187`](../../commit/a64c1875ec8c82ef348d316e0fe39afdd8a557c0))

- Auto-update CHANGELOG.md [skip ci] ([`f01b630`](../../commit/f01b630e57b251def8ef443d327fff65e1c3a077))

- Auto-update CHANGELOG.md [skip ci] ([`a39bf18`](../../commit/a39bf1857f99d34148945cb457da807cce9f19c1))

- Auto-update CHANGELOG.md [skip ci] ([`04d8459`](../../commit/04d845997ff4962a6f16757465b6d209587f5e38))

- Auto-update CHANGELOG.md [skip ci] ([`da29fcf`](../../commit/da29fcf0f077be7686998aafe67636a65f1bbd96))

- Auto-update CHANGELOG.md [skip ci] ([`e8f131e`](../../commit/e8f131ec7b8c6578efbaef9932a41084d1e0a502))

- Auto-update CHANGELOG.md [skip ci] ([`4233fed`](../../commit/4233feda9d0803ec22a84d7394423e762736d000))

- Add contract upgrade playbook for live Soroban contracts ([`9669942`](../../commit/9669942e0b1a0b741625cf66d5589abf32033199))

Closes [#1195](../../issues/1195)


- Note checkpoint_state already implemented ([#1162](../../issues/1162)) ([`e949130`](../../commit/e9491304c23529d70655869869b968f18e5caaea))

- Auto-update CHANGELOG.md [skip ci] ([`8b36ee2`](../../commit/8b36ee2abf4ab9c48a55697f84b3cb5b3aea5429))

- Auto-update CHANGELOG.md [skip ci] ([`4242992`](../../commit/424299233378789152ad6fbaa67217e87426f75e))

- Auto-update CHANGELOG.md [skip ci] ([`25e392a`](../../commit/25e392abc068e5c7a7e6c84c6ef37d464b965e7f))

- Auto-update CHANGELOG.md [skip ci] ([`a20f195`](../../commit/a20f1958e4705dbf0e54709d73cf44f05b7379c8))

- Note that no duplicate 0008 migration prefix exists on main ([#1155](../../issues/1155)) ([`18f1928`](../../commit/18f1928f0ff87173c889a6904c3c7b6918b80b01))

- Auto-update CHANGELOG.md [skip ci] ([`1805f6d`](../../commit/1805f6de5570c2d5034b90075d2cbfb8b0956e58))

- Auto-update CHANGELOG.md [skip ci] ([`56b48cd`](../../commit/56b48cd01ac3b641f45afe292750f74a30077988))

- Auto-update CHANGELOG.md [skip ci] ([`9c0f51e`](../../commit/9c0f51e537081658137e9d2b37cb57ae38d42da3))

- Auto-update CHANGELOG.md [skip ci] ([`f984ca4`](../../commit/f984ca4c0fa390f36af92e70621f2911b707c697))

- Auto-update CHANGELOG.md [skip ci] ([`6d38d2d`](../../commit/6d38d2d426f791559f39147b8b074605940b1c47))

- Auto-update CHANGELOG.md [skip ci] ([`fe99aae`](../../commit/fe99aae594ab7e748415988da3641bb971567eea))

- Auto-update CHANGELOG.md [skip ci] ([`cafb672`](../../commit/cafb6722df9a7b3f7776583399c10eba7bddadfc))

- Auto-update CHANGELOG.md [skip ci] ([`a67f935`](../../commit/a67f9351de84fe5a74f22ca3d774b160f0b89704))

- Auto-update CHANGELOG.md [skip ci] ([`960c4eb`](../../commit/960c4eb76a3f8406d8855d3cd88713b048642e14))

- Auto-update CHANGELOG.md [skip ci] ([`ddf0ee1`](../../commit/ddf0ee10e5cfce97877e8ede6d24f87cf8be4f7c))

- Auto-update CHANGELOG.md [skip ci] ([`5569330`](../../commit/5569330cb81e49574005d1f95283356b02c1623d))

- Auto-update CHANGELOG.md [skip ci] ([`077fa34`](../../commit/077fa3462dd86924903d2df1e66da667e97bdaff))

- Auto-update CHANGELOG.md [skip ci] ([`7cf22a7`](../../commit/7cf22a746b9d7ca31a986a121cbddbf5838e8bf2))

- Compile runbook index mapping each operational alert to its exact recovery procedure ([`e1e5363`](../../commit/e1e53636779d62dc6b16d532de55a7af1e6b9ac3))

- Auto-update CHANGELOG.md [skip ci] ([`10e6d72`](../../commit/10e6d7245e802c120556b5c3f6c6b182c4c736c1))

- Auto-update CHANGELOG.md [skip ci] ([`c2742ac`](../../commit/c2742ac870d86c0ce1d6d7af85ebdf25dfe7092d))

- Auto-update CHANGELOG.md [skip ci] ([`0670956`](../../commit/067095630146ab2da49e25c029990bffe8a4be84))

- Auto-update CHANGELOG.md [skip ci] ([`6dc3378`](../../commit/6dc33781ee4f6612f3b0679490763b64ba7ca084))

- Auto-update CHANGELOG.md [skip ci] ([`1bdab8d`](../../commit/1bdab8d66a9de33c0b1a37b60d2cbdc050c43647))

- Auto-update CHANGELOG.md [skip ci] ([`31bf74c`](../../commit/31bf74c43d63faff4361969f1a10c79efee17144))

- Auto-update CHANGELOG.md [skip ci] ([`fb067d1`](../../commit/fb067d1ed5dd07be60f8832fb7155c3d65feaf5c))

- Auto-update CHANGELOG.md [skip ci] ([`9f90040`](../../commit/9f900407086563b8eeb8b05547ab292223aa44ca))

- Auto-update CHANGELOG.md [skip ci] ([`7c03380`](../../commit/7c033801d6a07d131ae62abe8349c926882e8c8a))

- Auto-update CHANGELOG.md [skip ci] ([`550b774`](../../commit/550b774c7cd3e46fbe0ce84c2a8aba802afd25d6))

- Auto-update CHANGELOG.md [skip ci] ([`092d267`](../../commit/092d267be498b29ba1e5ac1852fd299ed70900fb))

- Auto-update CHANGELOG.md [skip ci] ([`4a27fc6`](../../commit/4a27fc646d8709a95609701f9e57e7c08a3b7114))

- Auto-update CHANGELOG.md [skip ci] ([`f6afe0d`](../../commit/f6afe0d18558710e8f6779d10bd1560ecf5a010b))

- Auto-update CHANGELOG.md [skip ci] ([`4e7ea61`](../../commit/4e7ea611441b0b7c7d3106ae388bc1c98beea083))

- Auto-update CHANGELOG.md [skip ci] ([`defb4ce`](../../commit/defb4cef31cd42145306fb563d280767422117c4))

- Auto-update CHANGELOG.md [skip ci] ([`69c3c67`](../../commit/69c3c6704120dcb838402b0c4d8d7027a9a9004b))

- Auto-update CHANGELOG.md [skip ci] ([`1ce17cb`](../../commit/1ce17cb5d0ae11f1f73526c883b9d464f7db70c8))

- Auto-update CHANGELOG.md [skip ci] ([`bd9e6f6`](../../commit/bd9e6f6ae1e2344c9ef40279b9aa8acdfda9da3c))

- Auto-update CHANGELOG.md [skip ci] ([`d9e81b7`](../../commit/d9e81b717920fa6b7a26e3be93d0f35634c989a8))

- Add public documentation for bond deposits, challenge windows, and slashing rules ([`d507fab`](../../commit/d507fabc7c2934c636eb22a1731e4d0a90370f41))

- Auto-update CHANGELOG.md [skip ci] ([`07fe28e`](../../commit/07fe28e47c9502a0caba157cf0b130ecce748283))

- Auto-update CHANGELOG.md [skip ci] ([`f3c9872`](../../commit/f3c98723126b98f9bea71de5a7d3f4209c061e2b))

- Auto-update CHANGELOG.md [skip ci] ([`12ebff1`](../../commit/12ebff19105220c7724abb8d8567796784d54021))

- Auto-update CHANGELOG.md [skip ci] ([`cb31d0a`](../../commit/cb31d0afd879d895594f0c2583e90834679a6b45))

- Auto-update CHANGELOG.md [skip ci] ([`fff7807`](../../commit/fff7807d42233b6f630b4f58b6cf0409c2472a44))

- Auto-update CHANGELOG.md [skip ci] ([`4cbcdde`](../../commit/4cbcdde7c9a3ecc0925595a0e9b7af21d3949275))

- Auto-update CHANGELOG.md [skip ci] ([`94c4279`](../../commit/94c42798988f72944c9a6304e18bb72060fa99d8))

- Auto-update CHANGELOG.md [skip ci] ([`bb1f665`](../../commit/bb1f665a919a2b0d9b1e18f63f3f7122204ccf03))

- Auto-update CHANGELOG.md [skip ci] ([`ae389b7`](../../commit/ae389b700892fb2818ba1f910e878e0cb9682390))

- Auto-update CHANGELOG.md [skip ci] ([`6a5ac8a`](../../commit/6a5ac8ab4f84444a567c815942c1be642ec319da))

- Auto-update CHANGELOG.md [skip ci] ([`a954297`](../../commit/a954297e05524281c6fe2ee5595c6a0b4de93f55))

- Auto-update CHANGELOG.md [skip ci] ([`df76398`](../../commit/df763988e479afdfa18c2a322b814d5d6e3e6f5d))

- Auto-update CHANGELOG.md [skip ci] ([`b45c611`](../../commit/b45c6111c8e3f46bd1c1237e443a98654f9e5198))

- Auto-update CHANGELOG.md [skip ci] ([`e71c08a`](../../commit/e71c08aea5b61f0b172f76fce66605f53a17dfcd))

- Auto-update CHANGELOG.md [skip ci] ([`c7d4497`](../../commit/c7d4497bba68ac719ac432e88b604cccc0c0f484))

- Auto-update CHANGELOG.md [skip ci] ([`fb86f46`](../../commit/fb86f4607288eb7143209c9283c75ff5a53719dc))

- Auto-update CHANGELOG.md [skip ci] ([`04e03a1`](../../commit/04e03a1546f6295afacb20cfd1dd7098b25abc9c))

- Auto-update CHANGELOG.md [skip ci] ([`4b07303`](../../commit/4b073032ea87f41c79bac0821473513962ec68e1))

- Auto-update CHANGELOG.md [skip ci] ([`6a8952c`](../../commit/6a8952c6bf5aee832e479db4196c17bbecf761ee))

- Auto-update CHANGELOG.md [skip ci] ([`21be3f2`](../../commit/21be3f2cf122fce3727ef37e97ef4096d4e40ebf))

- Auto-update CHANGELOG.md [skip ci] ([`6eb65ed`](../../commit/6eb65edc51a6743dcfdd2b9e83fc19c919ca8468))

- Auto-update CHANGELOG.md [skip ci] ([`023c511`](../../commit/023c51174b12f2720c40c8da1b9db19d4a47a0f7))

- Auto-update CHANGELOG.md [skip ci] ([`f76dd57`](../../commit/f76dd5753d61f8ac857dcea37391aed37cdef53e))

- Auto-update CHANGELOG.md [skip ci] ([`56295de`](../../commit/56295de01c5a70d247292ac42c446b96a1c46d4c))

- Auto-update CHANGELOG.md [skip ci] ([`df45aa3`](../../commit/df45aa3ccd5217cd703bbc30fb6148424a37feea))

- Auto-update CHANGELOG.md [skip ci] ([`dbc88a1`](../../commit/dbc88a16b9a22db110cef890e8ff377aa262f53c))

- Auto-update CHANGELOG.md [skip ci] ([`861b291`](../../commit/861b29193901a0dd8da9ef533e52d9dc133c241d))

- Auto-update CHANGELOG.md [skip ci] ([`4f33da4`](../../commit/4f33da42706c10acafb4e1a6c6e4ba0843430220))

- Auto-update CHANGELOG.md [skip ci] ([`c8ad944`](../../commit/c8ad9441917c159da99729fc9c161baf26bd6cda))

- Auto-update CHANGELOG.md [skip ci] ([`8607095`](../../commit/86070959f45ec1302a00de076575c8b4cb23747b))

- Auto-update CHANGELOG.md [skip ci] ([`3167e8a`](../../commit/3167e8a3b120dc11e07b26f3145f109e05cd5f89))

- Auto-update CHANGELOG.md [skip ci] ([`bb1eeca`](../../commit/bb1eeca69ae041ef18b3528953e010a2a29d843e))

- Auto-update CHANGELOG.md [skip ci] ([`65cac23`](../../commit/65cac237e43d54522170090734f8fbccb8b9ce66))

- Auto-update CHANGELOG.md [skip ci] ([`616702f`](../../commit/616702f6934a56e1f80441936d24811849a0a757))

- Auto-update CHANGELOG.md [skip ci] ([`da5607d`](../../commit/da5607da63529381e11704d54e44b442d021ec5b))

- Auto-update CHANGELOG.md [skip ci] ([`3a10d00`](../../commit/3a10d00550e5c586407a2ef978a34f7f3d328f90))

- Auto-update CHANGELOG.md [skip ci] ([`314822e`](../../commit/314822ec34b7f18d0ed99fc4fbda31490f2d4d35))

- Auto-update CHANGELOG.md [skip ci] ([`5f131b9`](../../commit/5f131b91d28dd0a0af5d90b2fe467893d8334eca))

- Auto-update CHANGELOG.md [skip ci] ([`7116486`](../../commit/71164862dbfa5047da2ff728a8663fe028223a77))

- Auto-update CHANGELOG.md [skip ci] ([`e846fba`](../../commit/e846fba3a10e00749812ffd3a04abd3ef6e390af))

- Auto-update CHANGELOG.md [skip ci] ([`281650d`](../../commit/281650dbbc5ed8a30b2e82d8ba39549e65c26f76))

- Auto-update CHANGELOG.md [skip ci] ([`1e2ac6a`](../../commit/1e2ac6a638e96e404aafb821ec18e96cd469bccc))

- Auto-update CHANGELOG.md [skip ci] ([`05f4eda`](../../commit/05f4edac9aa8370cb1614b05644c9d06197a0164))

- Auto-update CHANGELOG.md [skip ci] ([`f73f414`](../../commit/f73f414ab11985b7e7e0b8c8f8d7ec02c435b809))

- Note [#803](../../issues/803) RPC client recreation already implemented ([`cb5671e`](../../commit/cb5671eb67d5947298715e066b25f15d80c67d41))

- Note [#801](../../issues/801) GET /api/contracts already implemented ([`23dfd3d`](../../commit/23dfd3d7a86b67b47d9b79fd0162c3f5f79cc0da))

- Note [#800](../../issues/800) EventTable stable keys already implemented ([`9fabe3f`](../../commit/9fabe3f40e51cdac03fa881c07ac12ffb148f957))

- Auto-update CHANGELOG.md [skip ci] ([`ed86ee1`](../../commit/ed86ee159751eebede0327182ac2be5bd1fb252e))

- Note [#799](../../issues/799) ContractPage events guard already present ([`f62fbf2`](../../commit/f62fbf2eaf909da89bafa03985b27e5c69a25800))

- Note [#798](../../issues/798) WalletPage Next button already fixed ([`7d6649c`](../../commit/7d6649c48391cfb06710f34c640426da92d4dbba))

- Note [#797](../../issues/797) event count summary already implemented ([`73885db`](../../commit/73885dba5fe594c8f9439d199b1844ba605df7da))

- Note [#796](../../issues/796) function filter dropdown already implemented ([`b58be92`](../../commit/b58be92898ff90a15ae7671b78ca64a07a0c4e11))

- Auto-update CHANGELOG.md [skip ci] ([`bbe2429`](../../commit/bbe2429b4ac4a5f85ee6f9cb7dca3929a80d5035))

- Note [#807](../../issues/807) already implemented ([`c988b2e`](../../commit/c988b2e357ab196b708620ba8411ee470dbf1832))

- Note [#806](../../issues/806) already implemented ([`f68ad73`](../../commit/f68ad7333a66f061e35b2338f9d675c912227aa1))

- Note [#805](../../issues/805) already implemented ([`59a0af9`](../../commit/59a0af9f348e4bfbd04c61674ec2c40b123c0296))

- Note [#804](../../issues/804) already implemented ([`fb888a0`](../../commit/fb888a031d6aea7289982a8b3a63200d378a5aba))

- Auto-update CHANGELOG.md [skip ci] ([`d93f7e2`](../../commit/d93f7e2f38ddd854523b1484c8a321920a0907fd))

- Note [#811](../../issues/811) is already implemented on main ([`35bf3f8`](../../commit/35bf3f8429c0679a9578cf015712a744e24733af))

- Note [#810](../../issues/810) is already implemented on main ([`be133e2`](../../commit/be133e28ee18659e49e40f6a2f25f1132af1bb9d))

- Note [#809](../../issues/809) is already implemented on main ([`4dbfb9a`](../../commit/4dbfb9a94f8cb77ad34a631a53cc780722e2ed5c))

- Note [#808](../../issues/808) is already implemented on main ([`cb3631e`](../../commit/cb3631ede028afbcbcfaa4dfb9b9d772d9ef58e4))

- Auto-update CHANGELOG.md [skip ci] ([`c842703`](../../commit/c842703040a0af99c594bcca29d249461deebb31))

- Note [#795](../../issues/795) search debounce already implemented ([`a1fa90f`](../../commit/a1fa90f78288aeda1f1997b639d187bd4fe80bd5))

- Note [#794](../../issues/794) skeleton loading states already implemented ([`7f0ad23`](../../commit/7f0ad23ebd8b4f32980d2c1510a3d5841c8bba73))

- Note [#793](../../issues/793) CopyButton ariaLabel already implemented ([`943178e`](../../commit/943178e11116434ba982c3652601c62ee3d9d8da))

- Note [#792](../../issues/792) seq validation already implemented ([`57cc1b9`](../../commit/57cc1b9250d1e01f4894d4e7752ddee90dc3f47c))

- Auto-update CHANGELOG.md [skip ci] ([`575e7aa`](../../commit/575e7aa730deefdff79a597dd7cd4aae0647b84c))

- Auto-update CHANGELOG.md [skip ci] ([`c9644e4`](../../commit/c9644e49f02312e55fd077acca057d2f69056ef9))

- Auto-update CHANGELOG.md [skip ci] ([`f79a97a`](../../commit/f79a97a5f7c033a4b45ee860305c9c5367401732))

- Auto-update CHANGELOG.md [skip ci] ([`6a9d89f`](../../commit/6a9d89faed6d3d169ba21e40ffcfaee6f46217a0))

- Auto-update CHANGELOG.md [skip ci] ([`ce2cd15`](../../commit/ce2cd157445fc59f2aa2d2d5ea902c0442e7a51c))

- Auto-update CHANGELOG.md [skip ci] ([`b197139`](../../commit/b197139bd49727392a3a8c231954b8aa638444a8))

- Auto-update CHANGELOG.md [skip ci] ([`5ea7331`](../../commit/5ea7331f6945c1c6fae810de41c7ab73b79354cb))

- Auto-update CHANGELOG.md [skip ci] ([`dc23c01`](../../commit/dc23c01989eab5d84c36756240d38569e93c307a))

- Auto-update CHANGELOG.md [skip ci] ([`502ba1b`](../../commit/502ba1bb354c0ed9ca52510de8c058bcf5f026d6))

- Auto-update CHANGELOG.md [skip ci] ([`a449e58`](../../commit/a449e5893782c0d039f580232e000354786ac766))

- Auto-update CHANGELOG.md [skip ci] ([`18dd8bc`](../../commit/18dd8bc8e62397d3214ed568210dfdad84a5c102))

- Auto-update CHANGELOG.md [skip ci] ([`96a9e2f`](../../commit/96a9e2f17eacca410517e110ddf0c89667daf6a5))

- Auto-update CHANGELOG.md [skip ci] ([`2134a57`](../../commit/2134a57a69b3d086225f3affb7c0b5c40668a63a))

- Auto-update CHANGELOG.md [skip ci] ([`6b61255`](../../commit/6b612554c94649052e4a8fdaa4505641221f28d1))

- Auto-update CHANGELOG.md [skip ci] ([`bc83ced`](../../commit/bc83cedd948bcc6a645f6021c5afa2997d56d642))

- Auto-update CHANGELOG.md [skip ci] ([`1bf46a8`](../../commit/1bf46a8a9f247b1f3ab5301245ba80e0df0ba2b9))

- Auto-update CHANGELOG.md [skip ci] ([`073354b`](../../commit/073354b00b627491be90c82011d15c0da5020592))

- Auto-update CHANGELOG.md [skip ci] ([`f8cc6bd`](../../commit/f8cc6bd42ef625dfc6d3fb8e828f00a706c061ab))

- Auto-update CHANGELOG.md [skip ci] ([`64d24c3`](../../commit/64d24c36bdec3fc993011128f6fb39fd5bd928bd))

- Auto-update CHANGELOG.md [skip ci] ([`e42cd8b`](../../commit/e42cd8b0c9cdf8b7d4843973a5fd27febcc72818))

- Auto-update CHANGELOG.md [skip ci] ([`aa76762`](../../commit/aa7676255a07306bbb26b01afccc6806926e721c))

- Auto-update CHANGELOG.md [skip ci] ([`0afe35b`](../../commit/0afe35bccfcdd3a23864bd1e215408bcdbfb8880))

- Auto-update CHANGELOG.md [skip ci] ([`d275ce4`](../../commit/d275ce4bd562c8f665411bacfcde51ade2cc6bd6))

- Auto-update CHANGELOG.md [skip ci] ([`f758fd5`](../../commit/f758fd5b5dbbd826f98c1ef1cf829a6900a5e22c))

- Auto-update CHANGELOG.md [skip ci] ([`5488227`](../../commit/54882272aedaa66723ea7ad9160f87fe7921eb6c))

- Auto-update CHANGELOG.md [skip ci] ([`83a3473`](../../commit/83a3473beb147c060bb8b08f62032eec8ee4603d))

- Auto-update CHANGELOG.md [skip ci] ([`25150c0`](../../commit/25150c0b8bf454e45beed77cf96ba083f123d6b8))

- Auto-update CHANGELOG.md [skip ci] ([`c8a3e8f`](../../commit/c8a3e8f51b77932dbd9d3b1357dcf3cd06c24656))

- Auto-update CHANGELOG.md [skip ci] ([`8305968`](../../commit/830596888dd58a177aeebe51f2d0bd7948294481))

- Auto-update CHANGELOG.md [skip ci] ([`ca198df`](../../commit/ca198df4255301ed2c403fa3fd99793bb8e0076b))

- Auto-update CHANGELOG.md [skip ci] ([`b04a27e`](../../commit/b04a27e324eaa2800f5b73fb96bf5fd95f670c71))

- Auto-update CHANGELOG.md [skip ci] ([`40596c1`](../../commit/40596c172601f056e685b3396601dd081691f583))

- Auto-update CHANGELOG.md [skip ci] ([`552db35`](../../commit/552db35d00e929ba3a3999768af66432465a3878))

- Auto-update CHANGELOG.md [skip ci] ([`dad80c0`](../../commit/dad80c06e149e632f1a7c8fa6ea96e6680c9ff0f))

- Auto-update CHANGELOG.md [skip ci] ([`1cca5f8`](../../commit/1cca5f82a79c2ef73ee478b8327a4dee1b577c3b))

- Auto-update CHANGELOG.md [skip ci] ([`a2a6626`](../../commit/a2a6626612282c1a3671cf1fd77a7998a74e43f0))

- Auto-update CHANGELOG.md [skip ci] ([`f84205a`](../../commit/f84205aa6bf6002e90ac8efbe6120b5b87003652))

- Auto-update CHANGELOG.md [skip ci] ([`43a0c2c`](../../commit/43a0c2cae283ed71bc6fad269d93a63ab727912f))

- Auto-update CHANGELOG.md [skip ci] ([`ba0b6fb`](../../commit/ba0b6fb552ab3b9fc8c7f81cec1d99106952d965))

- Auto-update CHANGELOG.md [skip ci] ([`b3f537a`](../../commit/b3f537ac772eaa31e3655ddcf6bb787926d62596))

- Auto-update CHANGELOG.md [skip ci] ([`2db0487`](../../commit/2db0487179d36472701168dd7bcf55389cc0b0e6))

- Auto-update CHANGELOG.md [skip ci] ([`a079d4e`](../../commit/a079d4ef8211dd9662b6123f93d954ad0be4733d))

- Auto-update CHANGELOG.md [skip ci] ([`8ff57e4`](../../commit/8ff57e444a7176b192840d6dc5bbe219abc31329))

- Auto-update CHANGELOG.md [skip ci] ([`649b310`](../../commit/649b3109eea6a63dc73088f0a75df4ea6f0f5732))

- Auto-update CHANGELOG.md [skip ci] ([`07313ae`](../../commit/07313ae381624756d33f8d90290a979d3b03e70e))

- Auto-update CHANGELOG.md [skip ci] ([`d89fb76`](../../commit/d89fb7628c3ba5532af14ce9ef316d7dfe9588d4))

- Auto-update CHANGELOG.md [skip ci] ([`41a354c`](../../commit/41a354c38724e939a800fdea42bfb4311f7d7961))

- Auto-update CHANGELOG.md [skip ci] ([`86504f4`](../../commit/86504f4872c6620fe9ff86177201dfea73b75e14))

- Auto-update CHANGELOG.md [skip ci] ([`794b50e`](../../commit/794b50e925272991eb7fb7a6b7850949f3049229))

- Auto-update CHANGELOG.md [skip ci] ([`02f408c`](../../commit/02f408cffe1281391e353701550a61a8e4f9c4e0))

- Auto-update CHANGELOG.md [skip ci] ([`1cfc643`](../../commit/1cfc643791d2431c4b3f97c87dac5028598c3f4f))

- Auto-update CHANGELOG.md [skip ci] ([`ac18f6a`](../../commit/ac18f6ad35b9b8c1358b31fd2c04014674741f5d))

- Auto-update CHANGELOG.md [skip ci] ([`3d8b1de`](../../commit/3d8b1de4e6e2193be5de801c5a4b5ef9e29302e5))

- Auto-update CHANGELOG.md [skip ci] ([`7440e83`](../../commit/7440e8322c7b0e7da8a31ffbbb1ddf619a40a893))

- Auto-update CHANGELOG.md [skip ci] ([`ededb6b`](../../commit/ededb6b93522b02e0e225b63b970350d310dd0c8))

- Auto-update CHANGELOG.md [skip ci] ([`e109c95`](../../commit/e109c95990533074f7b32ecaac5192d1794f905d))

- Auto-update CHANGELOG.md [skip ci] ([`14b61dc`](../../commit/14b61dc9a86124722b4230ee3a22b438efc171ec))

- Auto-update CHANGELOG.md [skip ci] ([`09a1254`](../../commit/09a12541468238877ddb9c8a5e8ef538f428b408))

- Auto-update CHANGELOG.md [skip ci] ([`78cf7e2`](../../commit/78cf7e216964755ff68d176d0b0e70c01361145c))

- Auto-update CHANGELOG.md [skip ci] ([`0978cb8`](../../commit/0978cb8811912f61403f5cb15199f5a24f4160ef))

- Auto-update CHANGELOG.md [skip ci] ([`96bef84`](../../commit/96bef846f53002d3c8d637e795396fe6b30f12b1))

- Auto-update CHANGELOG.md [skip ci] ([`73a2fc3`](../../commit/73a2fc32d98f0fba1cc9a0561c9f34d58474edf8))

- Auto-update CHANGELOG.md [skip ci] ([`6f65ea6`](../../commit/6f65ea670192e67b9c9c7566219008543fd8901b))

- Auto-update CHANGELOG.md [skip ci] ([`8b37bbf`](../../commit/8b37bbf1fd37a748ed94303320ae8130dc0262bf))

- Auto-update CHANGELOG.md [skip ci] ([`c6c7c64`](../../commit/c6c7c64688bc20d8b0af135b7acc36e4457b79c7))

- Add emergency recovery section about permanent key loss ([`1d8f802`](../../commit/1d8f802104267b308e5ab6bf4842894e4496403e))

- Auto-update CHANGELOG.md [skip ci] ([`3651fd6`](../../commit/3651fd660a28416bb42b776a4052bff601c2b049))

- Auto-update CHANGELOG.md [skip ci] ([`806da8f`](../../commit/806da8ff966e0f1d892755508e3d69f1edd2711d))

- Add snapshot update instructions ([`7f6186a`](../../commit/7f6186a78c6a01dd0e38b92dbce373676225c497))

- Auto-update CHANGELOG.md [skip ci] ([`7f30f84`](../../commit/7f30f845bcce546a73488e15f378a497ee61c3d5))

- Auto-update CHANGELOG.md [skip ci] ([`98b9608`](../../commit/98b9608228bb49d4a2ab8bbefeda8ea1139c0da0))

- Auto-update CHANGELOG.md [skip ci] ([`b86cfe1`](../../commit/b86cfe10fd81adbe717a988f74b3e8febdc19f2e))

- Auto-update CHANGELOG.md [skip ci] ([`3095c76`](../../commit/3095c7652a9942fcbfc23f7a7435495cd275d109))

- Auto-update CHANGELOG.md [skip ci] ([`cd7650f`](../../commit/cd7650fea6c8b2f7645505353458e5c6d0d8cb81))

- Auto-update CHANGELOG.md [skip ci] ([`9cf9faa`](../../commit/9cf9faaa97fec34e7f532a865068f790452202d4))

- Auto-update CHANGELOG.md [skip ci] ([`2fd76c7`](../../commit/2fd76c7a0872682e768bb06d0b511a06a1370243))

- Auto-update CHANGELOG.md [skip ci] ([`81b919d`](../../commit/81b919d7152ed35210cd6f6d23056738ddf76cfc))

- Auto-update CHANGELOG.md [skip ci] ([`261d5f6`](../../commit/261d5f6281a52cb711dcdc549d6e8084a2b18ea7))

- Auto-update CHANGELOG.md [skip ci] ([`033f7a3`](../../commit/033f7a32e9fa2c8ac9d72684d344e08a1c1f964b))

- Auto-update CHANGELOG.md [skip ci] ([`914c72f`](../../commit/914c72ffe79395ea47f8fd2965ea1900e9c1f510))

- Auto-update CHANGELOG.md [skip ci] ([`dbeb400`](../../commit/dbeb4007050e4533b80b31dd8c2e67246fb0411e))

- Auto-update CHANGELOG.md [skip ci] ([`e3fca5f`](../../commit/e3fca5f828d9b608e06d9c4681cc5381da5411fe))

- Auto-update CHANGELOG.md [skip ci] ([`f30e7e1`](../../commit/f30e7e125cfcd9a1fcd32a1ff7a30ff28327e27a))

- Auto-update CHANGELOG.md [skip ci] ([`75074c9`](../../commit/75074c9a7160fcddaa5f8adc1d25ae11946c5ef1))

- Auto-update CHANGELOG.md [skip ci] ([`ada6b96`](../../commit/ada6b962732d5808ce0350f76055574f64a4d03e))

- Auto-update CHANGELOG.md [skip ci] ([`2b5bd65`](../../commit/2b5bd65f45eb55ef5534d7bf951e345dc508960e))

- Auto-update CHANGELOG.md [skip ci] ([`ce0cc39`](../../commit/ce0cc3991e752b191d69dc4091f8319076736068))

- Auto-update CHANGELOG.md [skip ci] ([`aeb2d39`](../../commit/aeb2d3966824bee99844d95bc2502022cb190f4e))

- Document GET /api/tokens/:id/volume and add decimals param ([`b512953`](../../commit/b5129536d0e0108978c33c1d93f53dae4ecbce8c))

- Auto-update CHANGELOG.md [skip ci] ([`0ff82b0`](../../commit/0ff82b0afa73997fface376a6441959c44ac7560))

- Auto-update CHANGELOG.md [skip ci] ([`8a5ef83`](../../commit/8a5ef8389fca5e8ec39a134e68bc9f3077fd2ddc))

- Auto-update CHANGELOG.md [skip ci] ([`3846d59`](../../commit/3846d5983235a147141d0b7341965b12303bb9ff))

- Auto-update CHANGELOG.md [skip ci] ([`e65789e`](../../commit/e65789ed540c0e4e8a424058d88eef23d566590f))

- Auto-update CHANGELOG.md [skip ci] ([`f7201b3`](../../commit/f7201b383ce7af4f9288e5087d3bd72113a40868))

- Auto-update CHANGELOG.md [skip ci] ([`2dc0400`](../../commit/2dc0400a37bd7dd94418273a2ae1abd86dd27cf5))

- Auto-update CHANGELOG.md [skip ci] ([`e3eabd2`](../../commit/e3eabd2e1d7b827fce42b24299ccbf3c47f325a7))

- Auto-update CHANGELOG.md [skip ci] ([`5d273dd`](../../commit/5d273dd1fe7383d2cfedccf43cccf53864bfddd1))

- Auto-update CHANGELOG.md [skip ci] ([`0c9ac09`](../../commit/0c9ac099ee45bfbd619c0455d6b292da263fcf4b))

- Auto-update CHANGELOG.md [skip ci] ([`4c6fcf4`](../../commit/4c6fcf4402649059fa993750584eac43dbcd7187))

- Auto-update CHANGELOG.md [skip ci] ([`b031ae7`](../../commit/b031ae7d10100b2a0e2bb5d4ae558d28d2965481))

- Auto-update CHANGELOG.md [skip ci] ([`3d538ec`](../../commit/3d538ec8e415785667740a702d09681f3b5aa3f3))

- Auto-update CHANGELOG.md [skip ci] ([`a951154`](../../commit/a95115440341111dd1c03dec58e94b8a7f810566))

- Auto-update CHANGELOG.md [skip ci] ([`fe6b590`](../../commit/fe6b590e8af9352bdec58a86ed65e447b403abbb))

- Auto-update CHANGELOG.md [skip ci] ([`cbaa3b9`](../../commit/cbaa3b99d8819537d2b1eec0794c4853e1726690))

- Auto-update CHANGELOG.md [skip ci] ([`07fedca`](../../commit/07fedca8254be28b38f5dd745581b05a02e4a2e4))

- Auto-update CHANGELOG.md [skip ci] ([`174d064`](../../commit/174d0645d2f1d14d56d3bf38fe6bde255e41520c))

- Auto-update CHANGELOG.md [skip ci] ([`c76b2f6`](../../commit/c76b2f6b16e1e36518bc31bc7b882e579afd63e7))

- Auto-update CHANGELOG.md [skip ci] ([`c72538b`](../../commit/c72538b09a9fcef2c86c50026af99e3d6705245d))

- Auto-update CHANGELOG.md [skip ci] ([`6cd5c41`](../../commit/6cd5c41f21f1399094420f1a03251b7924386e62))

- Auto-update CHANGELOG.md [skip ci] ([`90304fb`](../../commit/90304fb2a734e9e4f64660d636d42f6a79576cdb))

- Auto-update CHANGELOG.md [skip ci] ([`bcd14c7`](../../commit/bcd14c7dcd79720c93033f0414469926f468a40f))

- Auto-update CHANGELOG.md [skip ci] ([`b99cbce`](../../commit/b99cbce6f39353cbb35e53db58021846fb2f3ad9))

- Auto-update CHANGELOG.md [skip ci] ([`b0178f9`](../../commit/b0178f92e59be41908343c246fa84d333f4f7987))

- Auto-update CHANGELOG.md [skip ci] ([`2f01e74`](../../commit/2f01e7440fb80286f823cee453cfe22aeb4e6553))

- Auto-update CHANGELOG.md [skip ci] ([`64c2488`](../../commit/64c2488417fa0d6f93df6d6dc8b500cab5b767db))

- Auto-update CHANGELOG.md [skip ci] ([`193eeee`](../../commit/193eeee984e6e2cf5193124884bae892d6d428d9))

- Add issue and PR templates ([`a63913f`](../../commit/a63913ff65e8116ff4fdde38bbed0774001f6d9e))

- Fill TEAM.md with Sunday Abel's real information ([`93c8347`](../../commit/93c8347905599d235cf94ec8b8d7ca488ab370e4))

- Fill TEAM.md with real team information ([`d45fdb4`](../../commit/d45fdb41136db37d887b1fdf8159721ecb01b6b4))


### Features

- Add structured JSON request logging with X-Request-ID correlation ([`03816bd`](../../commit/03816bd3337537f69f4371925b9029872e4a000a))

Closes [#1309](../../issues/1309), Closes [#1310](../../issues/1310), Closes [#1311](../../issues/1311), Closes [#1312](../../issues/1312)


- Add skip link, themed badges and reduced motion support ([`8ded9e4`](../../commit/8ded9e40184dbf5ebb28429505d2b3669e7f8094))

- Add accessible focus management to dialogs ([`b3dcbb3`](../../commit/b3dcbb39effca6b3bc221615a0647a326c7fc157))

- Add Dockerfile and Kubernetes Deployment for the oracle daemon ([#1360](../../issues/1360)) ([`b2c05bd`](../../commit/b2c05bd7652882e0cd21bc6e823529598994549c))

Closes [#1360](../../issues/1360)


- Add per-adapter timeouts, size caps, schema validation and metrics ([#1359](../../issues/1359)) ([`8368a2b`](../../commit/8368a2bf25070439e708e4dba29bdcc72db7cdec))

Closes [#1359](../../issues/1359)


- Add read-only live balance audit mode ([#1371](../../issues/1371)) ([`5514e05`](../../commit/5514e0573993a6c78ed71478e1376d1f8aa56d8a))

- Add oracle dry-run mode safeguards ([#1362](../../issues/1362)) ([`051fe3f`](../../commit/051fe3fde4f903329a08a69b664c20de8d4520f9))

Closes [#1362](../../issues/1362)


- Add Kubernetes availability and network policies ([#1375](../../issues/1375)) ([`5f0cdee`](../../commit/5f0cdee234ba04eb96c946339f89643e5fdeaade))

Closes [#1375](../../issues/1375)


- Finalize uncontested outcomes and return submitter bond ([`55716bc`](../../commit/55716bca7d25b772ce32893b4a952b0d66597c35))

submit_outcome now records a Submission (submitter, outcome, bond,
  challenge deadline) and moves the market to Submitted instead of
  resolving it immediately. The new permissionless finalize_outcome
  resolves the market once the challenge window has passed and returns
  the submitter's bond, emitting oracle_finalized. challenge_outcome is
  only accepted while the window is open.

  Also fix existing bond accounting: the challenger's bond was recorded
  as 0 so expire_council_dispute never refunded it, and the submitter's
  bond had no refund path. Both are now refunded on expiry.

  The market crate did not compile on main; fix the unclosed
  current_odds, a stray duplicate submit_outcome signature, the truncated
  test module, String::to_bytes (absent in soroban-sdk 21), and an
  unfunded-bettor test.

  Refs [#1135](../../issues/1135)


- Add isolated Kustomize overlays ([#1386](../../issues/1386)) ([`c9bb0e9`](../../commit/c9bb0e97b1c60470f85dcdd02692ffb359860e18))

Closes [#1386](../../issues/1386)


- Prune expired oracle replay nonces ([#1368](../../issues/1368)) ([`ed455d8`](../../commit/ed455d8c3d37a0f7b76012205ecbdc40f1881d45))

Closes [#1368](../../issues/1368)


- Harden shared PostgreSQL pool config ([#1367](../../issues/1367)) ([`bb963ce`](../../commit/bb963cefcee04e2d302b9c29f26ca1de70b007b5))

Closes [#1367](../../issues/1367)


- Reconcile Prometheus metric names between metrics.js ([`ea2bb8b`](../../commit/ea2bb8bd3184f9b310f61cfca87ff19bfb699629))

- Add live market updates ([#1173](../../issues/1173)) ([`6963627`](../../commit/6963627805cdf873ecf50a70cb396d1abb45a589))

- Add oracle status badges to market cards ([#1167](../../issues/1167)) ([`3e8bc2c`](../../commit/3e8bc2c7cfba0e6aa4b9facdd0d9fe7a85dba0d0))

- [#1169](../../issues/1169) add challenge outcome modal with live countdown and optimistic update ([`498cdf1`](../../commit/498cdf1306473740bc030f207939bf10dab4a336))

- [#1170](../../issues/1170) add public dispute detail page with bonds, votes and timeline ([`fc7132d`](../../commit/fc7132dd0527cfa80f29e63d6a54ca09a937818f))

- [#1171](../../issues/1171) add Finalize Market action when challenge window expires ([`c9e94a7`](../../commit/c9e94a74e51702371edbfb862313644cefb1ff7b))

- [#1172](../../issues/1172) add user profile bond escrow tracking section (escrowed, returned, slashed) ([`544a652`](../../commit/544a6523ad20f2b05c28c70be54af2f8081f5e1d))

- Add multi-wallet Stellar connection support ([`63b2d7d`](../../commit/63b2d7d5ef387ebbd385ef2f98bedf4626c72ef8))

- Add referral link generator with dynamic social share cards ([`f958641`](../../commit/f9586412f49d73f6ddf2dc21fd8439766c06ace8))

- Add persistent light and dark theme toggle ([`021bd96`](../../commit/021bd968825621017dc0cc33bdeaf09854bc82f6))

- Add interactive ROI and payout calculator to BetSlip ([`e993f59`](../../commit/e993f59cd9b3c44210f446a0145a0de4e40fa209))

- Auto-finalize uncontested submissions ([`5663664`](../../commit/566366403829aca3e6073ffd25a714fa12372ede))

Add a daemon worker, on its own one-minute loop, that calls
  finalize_outcome for undisputed submissions past their challenge
  deadline. Claims use an expiring lease so a crashed worker's market is
  retried. Contract calls are serialized per worker key and no longer leak
  the key through execFile error messages.

  Refs [#1135](../../issues/1135)


- Halt resolution on bond escrow invariant mismatch ([`bb8f046`](../../commit/bb8f04659e576b0177342dcacca3471893d040a3))

Continuously compare recorded bonds with the escrow contract's XLM SAC
  balance and check each bond is returned or slashed in full. A violation
  trips a persistent circuit breaker, pages operations and blocks automated
  outcome submission until an operator resets it.

  Restore the dispute_bonds migration and queries, which were lost in a
  merge, and add a circuit_breakers table.

  Closes [#1134](../../issues/1134)


- Escalate council voting inactivity to PagerDuty ([`dcd141b`](../../commit/dcd141bf4fd5dfd06d6de239b3b774fdd60ba782))

Check active disputes hourly for council quorum and page the roster at
  24h, 48h and 60h of the 72h voting period. Incidents resolve once quorum
  is reached or the dispute closes; failed notifications are retried.

  Add the package scripts and lockfile the oracle CI job already expects.

  Closes [#1133](../../issues/1133)


- Generate OpenAPI spec for all registered endpoints ([#1150](../../issues/1150)) ([`e2547b5`](../../commit/e2547b5ea7cbe9f4e590fd9526e742547d8f5e49))

- Add Prometheus histograms and optional auth for /metrics ([#1152](../../issues/1152)) ([`782b563`](../../commit/782b5638634efcac43fcab1f61548c730506ff62))

- Propagate X-Request-ID through HTTP, DB queries and logs ([#1151](../../issues/1151)) ([`6408f0f`](../../commit/6408f0fe8e6853b9c11bf9628f04d70e7fffc93f))

- Enforce granular per-route rate limits ([#1149](../../issues/1149)) ([`0ba3b2c`](../../commit/0ba3b2cc6fe0493f390c41890b53d51caca44168))

- Implement Redis cache invalidation triggered by BetPlaced events ([`099f131`](../../commit/099f131528151da20f4db249315ae581ba9311a0))

Subscribe MarketCacheManager to Redis pub/sub channel stellar:events:mkt:bet.
  On receiving a BetPlaced event, immediately purge the stale cache keys
  market:\ and market:\:odds, then pre-warm the cache
  with updated totals and odds included in the event payload.


- Add council window expiry escape hatch with full bond refund ([`948d4aa`](../../commit/948d4aa2eb34add46fe164060de26ab3ce8294df))

Add permissionless `expire_council_dispute` in `contracts/market/src/lib.rs` executable strictly after `council_deadline` to cancel a stalled disputed market and refund any escrowed dispute bond.

  Closes [#1094](../../issues/1094), Closes [#1093](../../issues/1093)


- Add Finalize Market button after uncontested challenge window ([`e4817d0`](../../commit/e4817d0d4837058093b3dfe9b6ce2a61258e1f8f))

## Summary

  Closes [#995](../../issues/995)

  When a market’s challenge window ends with no challenge, the outcome is finalizable by any address — but users often miss that they can trigger finalization themselves. Markets were left sitting in a non-claimable state.

  This adds a clear **Finalize Market** action on the market page so anyone can finalize once the challenge deadline has passed, unlock payouts, and move the UI into the claimable state.

  ### What changed

  - On the market page, when `oracle_state === 'submitted'` and the current time is past `challenge_deadline`, show a prominent **Finalize Market** button.
  - Clicking the button calls `finalize_outcome` on Soroban.
  - On success:
    - Show a success/celebration toast
    - Refresh the page (or update local state) so the market transitions into the claimable UI
  - Button becomes available as soon as the challenge deadline has expired (no extra delay)

  ### Acceptance criteria

  - [x] Button is shown/enabled when the challenge window has passed uncontested
  - [x] Finalization transaction is submitted via Soroban `finalize_outcome`
  - [x] Success path shows feedback and refreshes so the market is claimable

  ### How to test

  1. Open a market in `oracle_state: submitted` with `challenge_deadline` in the past and no challenge.
  2. Confirm the **Finalize Market** button is visible and enabled.
  3. Click it, approve the wallet transaction, and verify:
     - Success toast appears
     - Page updates to the claimable/finalized state

  ### Notes

  - Finalization is permissionless after an uncontested challenge window, matching on-chain behavior.
  - No change to challenge or dispute flows — only the post-deadline finalization path


- Verify admin can add and remove council addresses ([`5672285`](../../commit/5672285f139a1facb37f7839a53ea16d10d31529))

Define `DataKey::Council` and `Error::InvalidThreshold` for the on-chain council registry and add `test_admin_can_add_and_remove_council_members` in `contracts/explorer/src/lib.rs`.

  Closes [#1092](../../issues/1092), Closes [#1091](../../issues/1091), Closes [#1090](../../issues/1090), Closes [#1089](../../issues/1089)


- Add ETag and If-None-Match HTTP caching headers on market endpoints ([`8209fd8`](../../commit/8209fd85580ff60e4f0f90283a4dc93589d1761b))

Add weak ETag + If-None-Match support and Cache-Control headers to the two
  market read endpoints to eliminate redundant full-payload responses for
  unchanged market data.


- Add oracle submissions endpoints ([`b475534`](../../commit/b4755346ddf71de0ba7753d2179120626cb75d09))

- Bridge SSE hub to Redis pub/sub market channel ([#1148](../../issues/1148)) ([`a52b7d1`](../../commit/a52b7d115dfa4da7be663665b88262416bf15377))

Add marketPubSub adapter with injected Redis interface, reconnect re-subscribe and clean stop


- Add SSE server for live market streaming ([#1147](../../issues/1147)) ([`9581cea`](../../commit/9581cea4e54fe51c9719965e813cb373ee4f7667))

Add MarketHub and /stream/markets and /markets/:id/live SSE routes. WebSocket not included (no ws dependency)


- Add stale-while-revalidate cache fallback ([#1146](../../issues/1146)) ([`485c3c8`](../../commit/485c3c8e55de6dcc72e2d2bbf4654bb90cf919f4))

Add SwrCache with soft/hard TTL, in-memory LRU fallback and circuit-breaker style degradation on backend errors


- Add single-flight cache coalescing ([#1145](../../issues/1145)) ([`bd21116`](../../commit/bd21116ed398622e38f375f25213789d68fe7814))

Add SingleFlight and getOrLoad so concurrent cache misses share one loader call. Not yet wired into routes


- Create resolution_audit_logs table ([#1160](../../issues/1160)) ([`a0925a5`](../../commit/a0925a53b247fe1c3c1e6b75927d4f0ab4f006d4))

- Create council_votes table ([#1159](../../issues/1159)) ([`3979383`](../../commit/397938336ff48acfb39dc441c190e2c234cb4b49))

- Add composite indexes on bets ([#1158](../../issues/1158)) ([`63dd56c`](../../commit/63dd56c1a1f7b05fbf73a3d1e5cdeda091dfbdfe))

- Add migrate:status CLI to list applied and pending migrations ([#1157](../../issues/1157)) ([`6e5ccc4`](../../commit/6e5ccc41d91e7c96bec5ce97887d91d11912cddd))

- Add bets archival policy, function and script ([#1163](../../issues/1163)) ([`f279880`](../../commit/f27988068e64efc8a073cdb5047d4a11d623790c))

- Create dlq_events table ([#1161](../../issues/1161)) ([`80a41b9`](../../commit/80a41b9e99e3916da9a10fcbfd704f0547b6c7c7))

- Add adapter freshness check, external API adapters, and resolution audit records (Closes [#1129](../../issues/1129), Closes [#1130](../../issues/1130), Closes [#1131](../../issues/1131), Closes [#1132](../../issues/1132)) ([`2f6a901`](../../commit/2f6a9016aeaa6e06c86752c6496144ead8d45587))

- Build scheduler daemon, Redis event pub/sub, telemetry, and integration test (Closes [#1118](../../issues/1118), Closes [#1119](../../issues/1119), Closes [#1120](../../issues/1120), Closes [#1121](../../issues/1121)) ([`ad07123`](../../commit/ad071239866ca01dd8caca2971acb9f3ddfae569))

- Implement multi-adapter consensus, auto-submission, auto-challenge, and batch upserts (Closes [#1117](../../issues/1117), Closes [#1122](../../issues/1122), Closes [#1123](../../issues/1123), Closes [#1124](../../issues/1124)) ([`f1f3e89`](../../commit/f1f3e89784988d1055eca7c52a99222ed8a26e5b))

- Implement Prometheus metrics, RPC retry jitter, schema validation, and drift detector (Closes [#1113](../../issues/1113), Closes [#1114](../../issues/1114), Closes [#1115](../../issues/1115), Closes [#1116](../../issues/1116)) ([`33f57ca`](../../commit/33f57cafc0c94d323382da9ff23ccbb439066eed))

- Implement DLQ retry worker, reorg detection, backfill runner, and advisory lock (Closes [#1109](../../issues/1109), Closes [#1110](../../issues/1110), Closes [#1111](../../issues/1111), Closes [#1112](../../issues/1112)) ([`65ad7b8`](../../commit/65ad7b8dda985958ef1361116ea8be0330e7a402))

- Collapse event dispatchers into unified routing registry and wire handlers (Closes [#1105](../../issues/1105), Closes [#1106](../../issues/1106), Closes [#1107](../../issues/1107), Closes [#1108](../../issues/1108)) ([`769ebec`](../../commit/769ebec0b94e027bb9c930e016bf9d1bb7c067a1))

- Add council events, bet limits, sybil resistance, and token burn (Closes [#1101](../../issues/1101), Closes [#1102](../../issues/1102), Closes [#1103](../../issues/1103), Closes [#1104](../../issues/1104)) ([`fa3f82b`](../../commit/fa3f82b01d0ebe874f1222925ab69300d776f930))

- Add migration linter and CI workflow ([#1156](../../issues/1156)) ([`41b61ba`](../../commit/41b61ba5bf50cca6d35e2f84b581e66acbc7eb08))

- Zod event validation with DLQ and single-writer advisory lock ([`8f03bea`](../../commit/8f03beab87b4bf52c9ab763d79ce0704762583bd))

Closes [#939](../../issues/939)
  Closes [#934](../../issues/934)


- Set up Prometheus scraping configuration and Prometheus alert manager ([`c83ca4b`](../../commit/c83ca4bfa0f2e3b7455dbb222a72fcf3dc6f27c2))

- Configure alert rules for stuck markets (>48h past expiry) and council inactivity ([`764231d`](../../commit/764231d5c6f5cc2a5ec1faa0b8be30588ac9e15f))

- Configure alert rules for indexer stall (lag > 100 ledgers) and RPC failure bursts ([`8c80654`](../../commit/8c80654a6306a6563a33ca22abc7253243bc9c9e))

- Add market, IPREDICT token and referral registry contracts ([`46a47ed`](../../commit/46a47edf7c80d55db317f50c33bfad01da23d3d7))

Closes [#926](../../issues/926)
  Closes [#924](../../issues/924)
  Closes [#923](../../issues/923)
  Closes [#921](../../issues/921)

  - token: multi-minter authorization (add_minter/remove_minter)
  - market: pause/unpause circuit breaker, packed MarketStatus enum with legacy migration
  - referral_registry: balance gate, cooldown, welcome bonus only after first bet


- Add politics and science-weather adapters ([`b76cff2`](../../commit/b76cff2b06c739da9d2ed5f689384eca51c4a4eb))

- Add Grafana dashboards for pipeline health, oracle states, and business KPIs (closes [#1024](../../issues/1024)) ([`f01972e`](../../commit/f01972e6abf25429044b1842fc7360f668ab96f7))

- Deploy public status page with network latency, RPC status, and indexer lag (closes [#1025](../../issues/1025)) ([`543bebc`](../../commit/543bebc8e7f1e740b13266749945de9b56bc1c2a))

- Wire oracle_submission and dispute event handlers into live event loop ([#932](../../issues/932)) ([`4b9ece9`](../../commit/4b9ece977f0fbd779fc100da5202090f03cd6451))

- Add database migration for oracle_submissions, oracle_disputes, and markets tables
  - Create oracle_submission handler to track submissions and update market state
  - Create oracle_dispute handler to record challenges and disputes
  - Create oracle_finalized handler to finalize oracle outcomes
  - Wire handlers into indexer event loop with automatic routing
  - Add invalidateMarketCache function for future Redis integration
  - Add human-readable descriptions for oracle events in decoder
  - Database state updates within 5 seconds of ledger confirmation
  - Challenge events trigger dispute tracking records as required

  Resolves [#932](../../issues/932)


- Automated DB backup with S3+PITR and contract upgrade playbook ([`f06cc54`](../../commit/f06cc54b3c99a532cc887300991fc47afc38064a))

Closes [#1018](../../issues/1018), closes [#1019](../../issues/1019)

  ## Issue [#1018](../../issues/1018) — Automated database backup and PITR

  - scripts/backup.sh: add optional S3 upload with SSE-KMS encryption and
    STANDARD_IA storage class; add post-upload object verification; add WAL
    archiving guidance in header comments
  - scripts/backup-restore-test.sh (new): auto-finds newest local dump,
    restores into a temporary database, verifies events and contracts table
    row counts, drops the test DB on exit; documents RPO ≤ 24h / ≤ 5min
    (WAL) and RTO ≤ 1h targets
  - docs/backup.md: rewrite as full PITR guide covering WAL archiving setup,
    postgresql.conf settings, archive_timeout, pg_stat_archiver verification,
    PITR restore procedure, S3 IAM policy, restore-test cron job, and
    cloud-provider backup comparison table
  - .env.example: add BACKUP_S3_BUCKET, BACKUP_S3_PREFIX, BACKUP_S3_REGION
    vars with inline documentation
  - Makefile: add backup, backup-upload, backup-restore targets; update help

  ## Issue [#1019](../../issues/1019) — Contract upgrade playbook

  - docs/CONTRACT_UPGRADE_PLAYBOOK.md (new): step-by-step playbook covering
    pre-upgrade checklist, clean WASM build and SHA-256 hash recording,
    Testnet deploy + e2e migration tests, byte-for-byte hash identity
    verification, mainnet multi-sig upgrade transaction, post-upgrade canary
    smoke test, rollback procedure (re-deploy previous WASM), abort
    contingency table, RPO/RTO and storage-migration notes


- Network status chip and contract error toasts ([#999](../../issues/999), [#1001](../../issues/1001)) ([`5dac915`](../../commit/5dac9159607ea77ad3617f421f0225ab5074d87e))

Issue [#999](../../issues/999) - Network and connection status indicator:
  - Add useNetworkStatus hook tracking navigator.onLine + SSE health
  - Add NetworkStatusChip component (Live/Reconnecting.../Offline) with
    colored animated dots rendered in the Nav header
  - Tests: 3 cases covering live, offline, reconnecting states

  Issue [#1001](../../issues/1001) - Map Soroban contract error codes 21-28 to friendly toasts:
  - Add frontend/src/lib/contract-errors.ts mapping codes 21-28 to
    human-readable messages and actionable resolution advice
  - Add ToastProvider/useToast in Toast.tsx for in-app notifications
  - Add useContractError hook that catches known contract errors and
    fires a toast; re-throws unknown errors
  - Wrap app root with ToastProvider in main.tsx
  - Tests: 7 cases covering all codes, unknown codes, both parse formats

  Closes [#999](../../issues/999)
  Closes [#1001](../../issues/1001)


- Interactive BetSlip ROI calculator, mobile responsive layout, referral link generator, dark/light theme toggle ([`70a5311`](../../commit/70a5311625e2bab534ea275ba51bd64aa0ad3192))

[#1005](../../issues/1005) - Add BetSlip.tsx with real-time parimutuel payout calculator:
    - Formula: payout = (stake / (pool + stake)) * totalPool * 0.98
    - Displays multiplier, net profit, ROI, and 2% protocol fee breakdown
    - Stake input + range slider + quick-select chips
    - aria-live payout breakdown updates in real time

  [#1007](../../issues/1007) - Mobile responsive layout improvements:
    - BetSlip renders as a fixed bottom-sheet drawer on viewports < 640px
    - All interactive touch targets >= 48px (buttons, inputs, chips)
    - Single-column layout on mobile; secondary table columns hidden
    - CSS transform-based slide-up animation for smooth drawer open

  [#1003](../../issues/1003) - Referral link generator at /referrals:
    - Generates unique referral URL from Stellar wallet address
    - One-click copy-to-clipboard with fallback for older browsers
    - One-click social share: X (Twitter), Telegram, WhatsApp
    - Pre-populated marketing copy in share URLs
    - Dynamic OpenGraph + Twitter Card meta tags updated client-side
    - Full og:image, og:title, og:description, twitter:card tags in index.html

  [#1004](../../issues/1004) - Dark/light theme toggle:
    - Full CSS custom property audit: --bg-primary, --bg-secondary,
      --text-primary, --text-secondary, --border-color, --accent, etc.
    - Explicit :root[data-theme='dark'] and :root[data-theme='light'] blocks
    - System prefers-color-scheme sync via MediaQueryList listener
    - localStorage persistence; system preference respected when no override
    - Theme toggle button in Nav with accessible aria-label and emoji icons

  Also fix pre-existing Home.tsx TypeScript errors (useCustom, activeFn undefined)


- Optimistic UI updates for bet submission ([#998](../../issues/998)) ([`67036e1`](../../commit/67036e13694756cf523bd944bb3f46178d28b140))

- Add Freighter wallet connect plus place_bet build/sign/submit pipeline
  - Render the optimistic bet in wallet history and the bet slip immediately
    after the wallet signature is confirmed
  - Show a pending spinner on the odds preview and block double-submits while
    a bet is in flight
  - Reconcile optimistic state via the indexer SSE stream and RPC
    getTransaction polling; drop the local row once the indexed event lands
  - Roll back the optimistic row with an error toast when the transaction is
    rejected, fails on-chain, or times out
  - Restore the router App shell clobbered on main (missing App.css import)
    and fix pre-existing tsc errors (ContractsPage event_count, api.test.ts
    abort signal) so the branch typechecks clean


- Configure one-command docker-compose local dev stack ([`7adde29`](../../commit/7adde29f74a29dfd4147289502c7248f102572f0))

Bring up the full PERO-J stack with a single `docker compose up --build`,
  addressing issue [#1016](../../issues/1016). The compose file now spins up PostgreSQL (with
  migrations pre-applied), Redis, a Soroban local sandbox node, the indexer
  API with hot-reload, and the frontend dev server with hot-reload, plus a
  one-shot seed service that pre-seeds test markets and simulated user
  accounts.


- Optimized multi-stage production Dockerfiles for the backend ([`bf3465a`](../../commit/bf3465a77285e6e96ad0194e2e12fb8d610f64c3))

Add a minimal, non-root production Docker image for the PERO-J backend
  (indexer/API), addressing issue [#1015](../../issues/1015).

  The PERO-J backend is a single Node.js service that serves the REST API,
  polls Soroban RPC, and optionally submits decoded events on-chain (the
  "oracle" role). One production image therefore covers the API, indexer, and
  oracle roles — there are no separate API/oracle services to build distinct
  images for, so separate Dockerfile.api/Dockerfile.oracle would be redundant
  for non-existent services. The indexer is plain JavaScript run directly with
  `node` (no TypeScript compile step), so the multi-stage build installs
  production dependencies and copies only the runtime code.


- Add automated staging deployment pipeline to testnet ([`f4ccf10`](../../commit/f4ccf108c4e3524e7a716b684938c63a044abcf3))

Add `.github/workflows/deploy-staging.yml` which deploys the latest `main`
  to the staging environment on Stellar testnet on every merge, addressing
  issue [#1014](../../issues/1014).


- Add dedicated dispute_votes table and aggregation queries ([`3c0cebd`](../../commit/3c0cebd713b5220ac364ff611849691170d28dfe))

- Add oracle submitter portal and participation interface ([`4d1c395`](../../commit/4d1c395eedb2ff37ed616c6b8a21e582911020c3))

- Wire orphaned handlers for claim, fee_withdrawn, and reward_points ([`7679e7d`](../../commit/7679e7da76b1f4458562d38f74ed101d7df91ad3))

- Add database migration [#7](../../issues/7) for user_balances, claims, fees, and rewards tables
  - Implement handleClaim, handleFeeWithdrawn, and handleRewardPoints
  - Add 10 new database methods for CRUD operations on new tables
  - Wire handlers into event processing loop with error isolation
  - Add human-readable descriptions for new event types
  - Create comprehensive integration test suite
  - Add handler documentation and implementation guide

  Resolves [#931](../../issues/931)


- Reject stale adapter responses with failover ([`11fb743`](../../commit/11fb743a6a8ce4df031766e9b851c44e8c61f045))

- Persist indexer ledger checkpoints atomically ([`6a5df6f`](../../commit/6a5df6f0b3940158cf32a68f562841e6568af899))

- Unmapped event telemetry, Redis pub/sub, oracle signature verification and circuit breaker ([`e55b62f`](../../commit/e55b62fbc7cd8235f872e9360cfc7788ec1d74d6))

Closes [#942](../../issues/942)
  Closes [#943](../../issues/943)
  Closes [#950](../../issues/950)
  Closes [#952](../../issues/952)


- Unify event routing and backfill ([`36a1d2b`](../../commit/36a1d2bca347b3da1bbe1601f70d8670b6a6100d))

- Add on-chain council member registry ([`d55d33a`](../../commit/d55d33aaa0e7908ca234e5b24ca0772d4d2f2a90))

Closes [#916](../../issues/916)


- Add token burn, global bet limits, council events and BetPlaced indexer handler ([`26117b8`](../../commit/26117b83697d5d99e8d46cb3eef14cc9e13163ec))

Closes [#925](../../issues/925)
  Closes [#927](../../issues/927)
  Closes [#928](../../issues/928)
  Closes [#930](../../issues/930)

  - ipredict-token: burn(caller, amount) with balance check, atomic supply update, ("token","burned") event
  - market: global per-address bet count/exposure caps, global and per-market max bet, admin-configurable
  - market: ("council","voted") and ("council","threshold_reached") events
  - indexer: bet-placed handler, atomic bets/markets update, idempotent on (tx_hash, event_index)


- Add oracle daemon, auto-submitter, DLQ retry worker and drift detector ([`2774d5e`](../../commit/2774d5e683b1e8292304bd6e8d24dc20b201df0f))

Closes [#936](../../issues/936)
  Closes [#937](../../issues/937)
  Closes [#945](../../issues/945)
  Closes [#946](../../issues/946)


- Add market contract with claim/fee events, one-sided cancel, dispute timelock and dynamic bonds ([`b92d551`](../../commit/b92d551be34674e9f2e684bf912b1c502a0f2a3b))

Closes [#913](../../issues/913)
  Closes [#914](../../issues/914)
  Closes [#917](../../issues/917)
  Closes [#919](../../issues/919)


- Implement BetPlaced cache invalidation and bond escrow invariant verification ([`4ae00bd`](../../commit/4ae00bd8206c3f54d3e003dae3512d9e8509e29c))

Closes [#968](../../issues/968), Closes [#958](../../issues/958)


- Implement cursor-based pagination and normalize /api/v1 routes ([`8815785`](../../commit/8815785cf1a0eaca8ce6e1e8336f06534500f2fe))

Closes [#966](../../issues/966), Closes [#965](../../issues/965)


- Persist resolution audit evidence ([`34d061a`](../../commit/34d061a528485e1539f873d4252f6f52d58b91ff))

Add immutable audit records with raw response evidence, hashes, and public verification endpoints.


- Monitor council inactivity ([`b5dac8c`](../../commit/b5dac8c7a912aa947664e47b9261e1656c9a2cdc))

Add hourly quorum checks and PagerDuty escalation at 24h, 48h, and 60h. Resolve alerts when quorum is reached or disputes close.


- Add oracle disputes endpoint ([`d7b3067`](../../commit/d7b3067a32c7983a079111764ecf94bb175e1773))

- Batch upserts, Prometheus metrics, and reorg detection ([`3991e23`](../../commit/3991e23a5295f42f2920b8fe878306c6e1124c91))

Closes [#941](../../issues/941)
  Closes [#940](../../issues/940)
  Closes [#935](../../issues/935)

  - batch events per ledger into one transactional multi-row INSERT
  - expose indexer_* metrics via prom-client at GET /metrics
  - track last 32 ledger hashes in indexed_ledgers; on mismatch roll back
    from the fork point and re-index


- Configure database pool size ([`df7e5bb`](../../commit/df7e5bbd7b70c022f583f715bd716993b77d7f55))

- Add SEP-41 token metadata endpoint ([#816](../../issues/816)) ([`77ee7d8`](../../commit/77ee7d8bd455a71a0235b348d35bef8f197496fb))

- Add onchain_seq nullable column to events table ([#828](../../issues/828)) ([`02757a5`](../../commit/02757a5ed2e1e4324ee70cf1f8ac8ebefc4e9883))

- onchain_seq BIGINT column declared in migration 1 (CREATE TABLE)
  - Idempotent ALTER TABLE ADD COLUMN IF NOT EXISTS in migration 2
  - db.upsertEvent() persists ev.onchain_seq ?? null as $10 parameter
  - Expand README two-sentence note into a full 'Event sequence namespaces'
    section with a comparison table documenting seq vs onchain_seq

  Closes [#828](../../issues/828)


- Add NotFound page with home link and catch-all route ([#826](../../issues/826)) ([`c5d060f`](../../commit/c5d060f7281b99e531072c641f3eeb2ded023a0b))

- Add NotFound page component with 404 heading and Go to Home link
  - Text suggests checking the URL and trying again
  - Use semantic <main> element with aria-labelledby for accessibility
  - Register catch-all path="*" route in App.tsx to render NotFound

  Closes [#826](../../issues/826)


- Document admin key loss recovery, add burn_from decoder, cache invalidation, and volume metadata warning ([`4ded529`](../../commit/4ded5297828e1097f9a0880d91ceb99ae2ffb0ab))

- SECURITY.md: expand Emergency Recovery to document consequences of losing
    the admin key (permanent un-administrability), prevention (hardware wallet,
    multi-sig), and the redeployment migration procedure for registered contracts
  - decoder: add burn_from SEP-41 case and export evictContractMeta for ABI
    cache invalidation
  - index: handle explorer 'update' events to evict stale ABI cache entries
    near-instantly instead of waiting for the 60s LRU TTL
  - api: log a warning and add metadata_warning field to /api/tokens/:id/volume
    when token metadata fetch fails and decimals default to 7
  - tests: add decoder coverage for burn_from and cache eviction


- Cache distinct functions with 60s TTL ([`4db23da`](../../commit/4db23dace61a67f5958f7ca3df211c840149c0bb))

- Persist onchain_seq and submit events to contract ([`e9592ee`](../../commit/e9592ee8f3e61e37766ed13b3251d05100baefb2))

Implements [#322](../../issues/322) and [#323](../../issues/323):
  - Update db.upsertEvent() to accept and persist onchain_seq from contract submissions
  - Create contract.js with submitEvent() function to call soroban contract
  - Update indexer to submit each decoded event to on-chain ExplorerContract
  - Capture returned onchain_seq and store it in database
  - Add tests for onchain_seq persistence

  The indexer now populates the on-chain EventDecoder contract, enabling
  cross-referencing between off-chain DB events and on-chain contract state.


- Add Phoenix ABI fixture and auto-register fixtures at startup ([`7eb7434`](../../commit/7eb743476e12058962652e99d406f76925960ccf))

Add a Phoenix DEX ABI fixture (phoenix-abi.json) alongside the existing
  StellarSwap and Blend fixtures, and register all ABI fixtures automatically
  during indexer startup. This satisfies ROADMAP deliverable 2.5 (ABI metadata
  for live testnet DEX/lending contracts) and extends decoded coverage to the
  third major Stellar DEX.

  Registration uses the existing idempotent upsertContractMeta path and tags
  each row registered_by="fixture".

  Closes [#381](../../issues/381), [#384](../../issues/384), [#380](../../issues/380), [#378](../../issues/378)


- Add SEP-41 approve decode case ([`862be45`](../../commit/862be450940e15799515f5d00d2d504d19bb749f))

Add a dedicated buildDescription case for the SEP-41 approve function so
  allowance flows (DEX router approvals, lending authorizations) render as
  'Address GA... approved GA... to spend on <contract>' instead of a generic
  function call.

  Closes [#402](../../issues/402), [#404](../../issues/404), [#397](../../issues/397), [#403](../../issues/403)


- Add dedicated expand button for long descriptions in EventTable ([`1a14bf3`](../../commit/1a14bf3abef7b40285eac0201fe2eeb8ff9d55ac))

- Add Docker Compose health checks for indexer and frontend services ([`dd0f0b0`](../../commit/dd0f0b07d3ddc3ec524bcdc9ae34a0963e84b738))

- Add GET /api/events/stream SSE endpoint and streamEvents frontend client helper ([`8b09874`](../../commit/8b098743013c3ade80ebfcb8bf86d42fe0b385b3))

Closes [#413](../../issues/413)


- Add Kubernetes deployment manifests and guide for indexer and frontend ([`8d4b8d3`](../../commit/8d4b8d35d79bf38976c77b6fe25c772635cee869))

Closes [#341](../../issues/341)


- Add Contracts directory page with debounced search ([`4a1062a`](../../commit/4a1062a207c67ec154515e7f038dec98ce460b3c))

- Add Contracts link to nav ([`5198fac`](../../commit/5198fac464dc43898374b96135542069b6eeb18c))

- Add /contracts route ([`c1cc83a`](../../commit/c1cc83ab64192a625fba7af771ae18882f628e99))

- Add frontend api.contracts() search helper ([`f880b57`](../../commit/f880b57dc0284ba64de3bf0296e7893002dcdadb))

- Add GET /api/contracts list endpoint with q param ([`49ee764`](../../commit/49ee764a893a5c9798c6b9b1a6957c43688bcef8))

- Add db.getContracts with name/description search ([`480e135`](../../commit/480e135d8a457ac459b77e8d4933157fd217d373))

- Add transfer_from case to buildDescription ([`dd4d9dd`](../../commit/dd4d9ddc6567d86df7956fd9fa05d3b204dbb174))

- Add make db target for PostgreSQL container ([`c91e6ee`](../../commit/c91e6ee080d6e4a467917e53cf0b778640500ec2))

- Add ContractPage ABI registration form for new contracts ([`cb7031c`](../../commit/cb7031ca20af229eb5cda50f877135700224371b))

When navigating to an unregistered contract ID, render a registration form
  (name, description, functions) instead of the static 'Contract not found.'
  message. Submitting the form calls api.registerContract() and invalidates
  the contract query cache so the metadata view renders immediately.

  - Added RegistrationForm component with field validation
  - Name field is required; description and functions are optional
  - Functions list supports add/remove with name + description per entry
  - Existing registered contracts are unaffected


- Add robots.txt and SEO metadata tags ([`b0a44b9`](../../commit/b0a44b9c791fea500efc5fce5d300df1a02124e0))

- Add GET /api/events/:seq/raw endpoint returning un-decoded XDR topics ([#347](../../issues/347)) ([`4fad1ff`](../../commit/4fad1ffa698ff16b57dcbbef5931e5df4372cd13))

- Add GET /api/stats endpoint returning total events, contracts, and unique addresses ([`7e85094`](../../commit/7e850948f004cf2aa468738f065e793f125413d8))

- Add Blend protocol ABI fixture and decoders for supply, borrow, repay, liquidate ([`c1afa70`](../../commit/c1afa7024c7b2fc849fdb235d6dd41168a7cfa79))

- Add GET /api/tokens/:id/metadata endpoint for SEP-41 token info ([`cf64494`](../../commit/cf644946ab35832fa9aac190439f167a8d816dfa))

- Add GET /api/contracts/:id/events endpoint ([#349](../../issues/349)) ([`dd1586e`](../../commit/dd1586ec51b4eaeba5fba15b1db67ea59d00fcda))

- Expose list of all registered contract IDs ([`86853e7`](../../commit/86853e7234fed2f523b18b6435f9f021f320660d))

- Add DataKey::ContractList to store Vec<BytesN<32>> of registered contracts
  - Append contract ID to list on every register_contract call
  - Add get_contracts() function to return all registered IDs
  - Add test_get_contracts_lists_registered_ids test

  Closes [#18](../../issues/18)


- Add end-to-end tests verifying full pipeline (contract → indexer → API → frontend) ([`b774907`](../../commit/b774907e44bc12dfc98166ccb479dac83c91db7a))

Adds a tests/e2e/ directory with Playwright-based E2E tests that:

  - Start a full local stack via Docker Compose (postgres + indexer + frontend)
    with a Stellar Soroban sandbox (stellar/quickstart)
  - Build and deploy the ExplorerContract WASM to the sandbox
  - Initialize the contract and register ABI metadata
  - Submit a test event via the contract's submit_event function
  - Wait for the indexer to poll and decode the event
  - Verify the event appears in the REST API
  - Assert the frontend renders the decoded description
  - Test navigation to event detail and contract pages
  - Verify pagination controls are functional

  The test infrastructure includes:
  - docker-compose.e2e.yml       — Extended stack with Soroban sandbox
  - helpers/deploy.js             — Automated contract deployment + seeding
  - fixtures/explorer-abi.json    — ABI fixture for the ExplorerContract
  - e2e.test.js                  — 7 Playwright test cases
  - playwright.config.ts          — Playwright configuration
  - package.json                 — Dependencies (@playwright/test, @stellar/stellar-sdk)
  - Makefile targets             — e2e-setup, e2e-build, e2e-up, e2e-down,
                                    e2e-deploy, e2e-test, e2e, e2e-ci
  - CI job in ci.yml             — Full E2E on PR/push to main

  closes [#109](../../issues/109)


- Add database backup script and documentation ([`aeb57d5`](../../commit/aeb57d5ed4f50e45ad3fb210f3fd7052d7108286))

Add automated PostgreSQL backup via scripts/backup.sh using pg_dump
  with configurable retention. Document daily cron job, restore
  procedure, and cloud deployment backup options (RDS, Cloud SQL).

  Closes [#106](../../issues/106)


- Add CI pipeline, Docker Compose infrastructure, and frontend containerization ([`99a233a`](../../commit/99a233a5e5a70cf17f53f05e8a956393bf6b048c))

- Add CHANGELOG, JSDoc types, Node version enforcement, and linting ([`b47f6dd`](../../commit/b47f6dd58d2b4e6997f1e52781c3ac4ebad33ccc))

Add automated changelog generation:
    - cliff.toml: git-cliff config following Keep a Changelog format
    - CHANGELOG.md: seeded from git history, auto-updated on push via GitHub Actions
    - .github/workflows/changelog.yml: auto-commit CHANGELOG.md when conventional commits are pushed
    - make changelog: local regeneration target

  Add shared type definitions via JSDoc:
    - indexer/src/types.js: DecodedEvent, ContractMeta, HealthState, VolumeResult typedefs
    - decoder.js, db.js, index.js: annotated with @typedef imports and full @param/@returns
    - indexer/jsconfig.json: enable checkJs and strictNullChecks for editor type checking

  Enforce Node 20+:
    - indexer/package.json: add engines field
    - indexer/.npmrc: engine-strict=true to fail npm install on old Node

  Add code quality tooling:
    - indexer/eslint.config.js: ESLint 9 flat config (eslint:recommended + strict rules)
    - indexer/.prettierrc: consistent formatting (2 spaces, double quotes, trailing commas)
    - indexer/package.json: add lint, format, format:check scripts
    - Formatted all indexer/src/**/*.js for style consistency

  Update documentation:
    - README.md: add CHANGELOG.md link to SCF documents table
    - Makefile: add changelog target


- SAC detection, SEP-41 metadata fetcher, compliance validator, 24h volume endpoint ([`057cf07`](../../commit/057cf0757b4973bea27ef31f6d314aec26850023))

- sac.js: detect SAC bridge contracts, append classic asset code in descriptions
  - sep41Metadata.js: fetch name/symbol/decimals via simulateTransaction (read-only)
  - validateSep41.js: simulate all 10 mandatory SEP-41 functions, return compliance bool
  - db.js: get24hVolume() aggregates transfer events with NUMERIC precision
  - api.js: GET /api/tokens/:id/volume returns 24h rolling volume, zero float rounding


- Implement ScVal→JS converter and ContractAuth decoder ([`ff28c8a`](../../commit/ff28c8affce32c1d63ed0d61573fa62343e6d69c))

Closes [#3](../../issues/3) — Parse ScVal Types to Native JavaScript Types
  Closes [#4](../../issues/4) — Extract and Decode ContractAuth Arrays

  ---

  ## Issue [#3](../../issues/3) — ScVal to Native JS Type Converter (indexer/src/scval.js)

  ### Problem
  The existing decoder.js called scValToNative() from @stellar/stellar-sdk directly,
  which works for simple cases but loses precision on large integers (i64/u64/i128/u128/
  i256/u256) because JavaScript's Number type only has 53 bits of safe integer precision.
  There was also no centralised, well-typed utility that the rest of the codebase could
  import for consistent ScVal handling.

  ### Solution
  Created indexer/src/scval.js exporting a single function scValToJs(val).

  How it works:
  - Switches on val.switch().name to handle every ScVal variant explicitly.
  - Primitive types (bool, void, u32, i32, string, symbol, bytes) map directly to their
    JS equivalents.
  - Large integer types (u64, i64, timepoint, duration, u128, i128, u256, i256) are
    returned as native BigInt values, reconstructed from their hi/lo word pairs using
    bitwise shift operations, preventing any precision loss.
  - scvVec recursively maps each element through scValToJs, producing a plain JS array.
  - scvMap iterates the key/value pairs and builds a plain JS object, with keys coerced
    to strings.
  - scvAddress decodes both scAddressTypeAccount (Ed25519 public key → G... address via
    StrKey.encodeEd25519PublicKey) and scAddressTypeContract (contract hash → C... address
    via StrKey.encodeContract).
  - Ledger key and contract instance variants return descriptive sentinel objects rather
    than throwing.
  - Unknown/unhandled variants fall back to String(val) so the function never throws a
    runtime error, satisfying the acceptance criterion.

  ---

  ## Issue [#4](../../issues/4) — ContractAuth Array Extractor/Decoder (indexer/src/auth.js)

  ### Problem
  When a Soroban transaction is submitted, the InvokeHostFunctionOp XDR contains an
  auth[] vector of SorobanAuthorizationEntry objects. These entries record exactly which
  addresses authorised the invocation, the replay-prevention nonce each signer used, and
  the full tree of contract function calls being authorised. None of this was surfaced by
  the indexer, making it impossible to display authorisation information in the explorer.

  ### Solution
  Created indexer/src/auth.js exporting extractContractAuth(input).

  How it works:
  - Input flexibility: accepts either a base64 XDR string (TransactionEnvelope or bare
    Operation) or an already-parsed InvokeHostFunctionOp object. The function tries to
    parse as a full envelope first, then falls back to a bare operation, so callers do
    not need to pre-parse.
  - Auth entry decoding (decodeAuthEntry): inspects the credentials discriminant.
    - sorobanCredentialsAddress: extracts the signer address (account → G... string,
      contract → C... string) and the nonce as a BigInt.
    - sorobanCredentialsSourceAccount: signer and nonce remain null (source account
      authorisation carries no explicit address/nonce fields).
  - Invocation tree decoding (decodeInvocation, recursive): decodes the rootInvocation
    and all nested subInvocations into plain objects containing:
    - type: 'contractFn' | 'createContract' | raw discriminant name
    - contractId: C... encoded contract address
    - functionName: string name of the authorised function
    - args: array of native JS values produced by scValToJs (reuses issue [#3](../../issues/3) utility)
    - subInvocations: recursively decoded child invocations
  - Return shape per entry: { signer, nonce, rootInvocation } — directly satisfying the
    acceptance criteria of exposing the signer address, the nonce, and the root function
    call authorised


- Add XDR ContractEvent decoder utility ([`27f0a64`](../../commit/27f0a64fc7a9dfaced7942c6d5847cf4f643f7a8))

- Add indexer/src/xdr_decoder.js: decodeContractEvent(base64Xdr)
    decodes a raw ContractEvent XDR string into { contractId, type,
    topics, value } using @stellar/stellar-sdk xdr + scValToNative.
    Handles SYSTEM, CONTRACT, and DIAGNOSTIC event types. BigInt values
    are serialised as strings for JSON safety.

  - Add indexer/test/xdr_decoder.test.js: 5 unit tests covering all
    three event types, required-field presence, and BigInt serialisation.

  - Add "test" script to indexer/package.json (node --test)


- Add full Soroban Smart Block Explorer ([`90eb8a3`](../../commit/90eb8a37521e0e8efb3a6bc1a6da83c755298a8f))

- Soroban smart contract (ContractRegistry + EventDecoder)
  - Node.js indexer: Soroban RPC polling, XDR decoder, PostgreSQL, REST API
  - React frontend: Home, ContractPage, WalletPage, EventPage
  - SCF submission docs: ROADMAP.md, BUDGET.md, TEAM.md, MANIFEST.md
  - stellar.toml, Makefile, .env.example, LICENSE, .gitignore



### Miscellaneous

- Add dashboard JSON validation ([#1390](../../issues/1390)) ([`fde28b9`](../../commit/fde28b9d55465c0d2fa8e00b81745dffb8a96d7d))

Closes [#1390](../../issues/1390)


- Align Stellar SDK versions ([#1382](../../issues/1382)) ([`9da7ff6`](../../commit/9da7ff6adb53216e0028f7c192f0a3ced7f2e284))

Closes [#1382](../../issues/1382)


- Finalize issue [#752](../../issues/752)-[#755](../../issues/755) fix tracking ([`02d8e36`](../../commit/02d8e36ab30abe8437a82e9815e39f02056d1938))

- Resolve maintenance issues 372 through 375 ([`bba5bb7`](../../commit/bba5bb70d9af7c6d34d3ea26cd144952dcd01a2f))

- Add governance, security, and development guidelines ([`5a1beab`](../../commit/5a1beab905033480fd579388b275e34fef45d31f))

- Add CONTRIBUTING.md with dev environment setup, branch naming convention,
    conventional commit format, PR checklist, code style standards, and bug
    report template
  - Add SECURITY.md with vulnerability disclosure process, supported versions,
    response timelines (24h acknowledgment, 72h triage), and responsible disclosure
    guidelines
  - Complete SEP-1 stellar.toml with mandatory fields: SIGNING_KEY, DOCUMENTATION
    (ORG_NAME, ORG_GITHUB, ORG_DESCRIPTION, ORG_URL, ORG_SUPPORT_EMAIL), and
    PRINCIPALS metadata. Include signing instructions for file verification.
  - Set NODE_ENV=production in Makefile indexer target to enable production
    optimizations in pino, express, and other Node.js libraries



### Performance

- Add response compression eligibility and body cap helper ([`b3a7de7`](../../commit/b3a7de7a18739345b30abec5d08823c545e46ba4))

Closes [#1303](../../issues/1303), Closes [#1305](../../issues/1305), Closes [#1306](../../issues/1306), Closes [#1307](../../issues/1307)


- Add chunked ledger range fetching and SIGINT checkpoint flush to backfill.js ([`8425c98`](../../commit/8425c9861a2de10ef7d992c5b5ef0468bdb84200))

- Add indexer/src/backfill.js with batched getEvents fetching:
    - parseBackfillArgs: --from-ledger, --to-ledger, --batch-size (default 100),
      --rps (default 10, 0=unlimited), --contract-id optional filter
    - createRateLimiter: interval-based throttle between RPC calls
    - fetchAndPersistBatch: one getEvents call per batch with cursor pagination,
      skips events beyond batchEnd, accepts upsertEvent override for testability
    - runBackfill: resumes from persisted checkpoint (checkpoint+1) on re-run,
      installs SIGINT/SIGTERM handlers that break after current batch and exit 0,
      flushes setBackfillCheckpoint after every committed batch

  - Add db.getBackfillCheckpoint() and db.setBackfillCheckpoint(ledger) to
    indexer/src/db.js using indexer_state key 'backfill_checkpoint'

  - Add 'backfill' npm script to indexer/package.json

  - Add indexer/test/backfill.test.js: 27 tests covering all acceptance criteria
    (batched RPC calls, checkpoint resume without duplicates, per-batch flush)


- Add LRU eviction bounds and hit/miss metrics to abiCache.js and sep41Metadata.js ([`d5032a1`](../../commit/d5032a12fa9face52cc99e0ff96f4567fb38bba2))

- Paginate market bettor queries ([`7845253`](../../commit/7845253eef0994772817d3c9123a54c728df99b8))

- Add mv_leaderboard_ranks materialized view and refresh ([#1164](../../issues/1164)) ([`fee4ec7`](../../commit/fee4ec7958a1dff4cdc500acf1130554184ae2e2))

- Configure connection pool sizing, idle timeouts, and connection recycling ([#989](../../issues/989)) ([`0a5a368`](../../commit/0a5a36859d6446ff8abc9de0dcfe839144096173))

- Eliminate polling latency with push-based market streaming ([`98e9a8e`](../../commit/98e9a8e3f5a7f18333f445c12b1e8bca01301281))

- Serve leaderboard from materialized view refreshed every 60s ([`2b406b4`](../../commit/2b406b4dce3bdfdbe65582ef57f4451b76bfc94d))

Closes [#988](../../issues/988)



### Refactoring

- Pluggable adapters with built-in rate limiting ([`fc02119`](../../commit/fc021195f570a744b26896d26daaad73a7798cac))

Add BaseAdapter (token bucket, timeouts, bounded retries) and an
  AdapterRegistry resolving adapters by market slug, then category.
  Convert Binance, CoinMarketCap and TheOddsAPI, and wrap the politics and
  science/weather sources in the same interface. Reject null prices,
  non-numeric thresholds and tied scores that previously resolved wrongly.

  Add the package scripts and lockfile the oracle CI job expects, and the
  market columns the daemon queries.

  Closes [#1136](../../issues/1136)


- Configure oracle bond parameters ([`e53a56d`](../../commit/e53a56d79981152494f5bcc1f248ece5492078a3))

- Add reusable BaseDataProviderClient with rate-limiting and retries ([`4c9413a`](../../commit/4c9413af2b8bb2212ba87c308d74b1bee2ac6123))


### Testing

- Consolidate lifecycle test location ([#1392](../../issues/1392)) ([`7e9942a`](../../commit/7e9942a6e276f302b03a328dc889ab9a4b40143f))

Closes [#1392](../../issues/1392)


- Expand staging smoke coverage ([#1384](../../issues/1384)) ([`faaee9f`](../../commit/faaee9f935fdfe9f8adeaa8a98c74674ae2c8da6))

Closes [#1384](../../issues/1384)


- Cover provider outages and schema breaks ([`e039c96`](../../commit/e039c960cf38fff695cf830cef13d3c3e013231d))

Drive the real poll loop through nock-simulated HTTP 500s, resets,
  timeouts, truncated bodies, invalid JSON and missing or malformed
  fields, asserting failures are logged, nothing is submitted, and other
  markets still resolve. Isolate per-market errors in pollOnce.

  Closes [#1137](../../issues/1137)


- Add API integration tests for pagination, filtering and errors ([#1154](../../issues/1154)) ([`8720fe8`](../../commit/8720fe8c8924c091cb9e3ee544d8f2f0094da5e5))

- Cover migration rollback/idempotency ([`407ce84`](../../commit/407ce844094bf26185e9eb3b16460234f17ef898))

Add PostgreSQL integration coverage for migration rollback, replay, and schema objects.


- Assert delegated token descriptions ([`cedb970`](../../commit/cedb9704377eb6d7c3f5d04def9f9e89736912d7))

- Transfer sends amount in event data per SEP-41 ([`5d467db`](../../commit/5d467db96421d79e171922ec8155cdbdfd227e2a))

- Add WASM sandbox integration test stubs ([`34a2dba`](../../commit/34a2dba4cf9dec0223758b8b5891a33584a9b96a))

Add a tests/integration/ directory with stub tests that document the
  intended integration test flow for the explorer contract deployed to a
  real Stellar CLI sandbox.  No WASM is compiled and no sandbox is
  required to run the stubs.

  Files added:
  - tests/integration/README.md         — setup instructions
  - tests/integration/run_integration.sh — shell CLI test harness
  - tests/integration/rust/Cargo.toml   — standalone test crate
  - tests/integration/rust/src/lib.rs   — Rust stub tests

  Closes [#24](../../issues/24)
  Closes [#25](../../issues/25)
  Closes [#27](../../issues/27)
  Closes [#28](../../issues/28)


- Add full test coverage for decoder, scval, sac, auth, sep41Metadata, validateSep41, db ([`2bbd439`](../../commit/2bbd439e443d94e48b205c6bbce641442f323c1b))

- Add indexer/test/decoder.test.js (10 tests)
  - Add indexer/test/scval.test.js (38 tests, all ScVal types + BigInt edge cases)
  - Add indexer/test/sac.test.js (13 tests, real XLM SAC contract ID on testnet)
  - Add indexer/test/auth.test.js (20 tests, pre-built base64 XDR fixtures)
  - Add indexer/test/sep41Metadata.test.js (6 tests, stubbed simulateTransaction)
  - Add indexer/test/validateSep41.test.js (8 tests, stubbed simulateTransaction)
  - Add indexer/test/db.test.js (20 tests, pg.Pool monkey-patched)

  Bug fixes in source modules:
  - Fix invalid DUMMY_SOURCE strkey in src/validateSep41.js (crashed at module load
    when Address.fromString() validated the checksum)
  - Fix invalid DUMMY_SOURCE strkey in src/sep41Metadata.js (crashed new Account())



### Build

- Bump @stellar/stellar-sdk from 12.3.0 to 17.5.0 in /oracle ([`6f9e136`](../../commit/6f9e13661e5003c3c189baa3a722ea18ebafb2c7))

Bumps [@stellar/stellar-sdk](https://github.com/stellar/js-stellar-sdk) from 12.3.0 to 17.5.0.
  - [Release notes](https://github.com/stellar/js-stellar-sdk/releases)
  - [Changelog](https://github.com/stellar/js-stellar-sdk/blob/main/CHANGELOG.md)
  - [Commits](https://github.com/stellar/js-stellar-sdk/compare/v12.3.0...v17.5.0)

  ---
  updated-dependencies:
  - dependency-name: "@stellar/stellar-sdk"
    dependency-version: 17.4.0
    dependency-type: direct:production
    update-type: version-update:semver-major
  ...


- Bump pg and @types/pg in /oracle ([`c803328`](../../commit/c80332816b0d3cacc2556dae37ad5554cae1725a))

Bumps [pg](https://github.com/brianc/node-postgres/tree/HEAD/packages/pg) and [@types/pg](https://github.com/DefinitelyTyped/DefinitelyTyped/tree/HEAD/types/pg). These dependencies needed to be updated together.

  Updates `pg` from 8.12.0 to 8.23.1
  - [Changelog](https://github.com/brianc/node-postgres/blob/master/CHANGELOG.md)
  - [Commits](https://github.com/brianc/node-postgres/commits/pg@8.23.1/packages/pg)

  Updates `@types/pg` from 8.11.10 to 8.23.1
  - [Release notes](https://github.com/DefinitelyTyped/DefinitelyTyped/releases)
  - [Commits](https://github.com/DefinitelyTyped/DefinitelyTyped/commits/HEAD/types/pg)

  ---
  updated-dependencies:
  - dependency-name: "@types/pg"
    dependency-version: 8.23.1
    dependency-type: direct:development
    update-type: version-update:semver-minor
  - dependency-name: pg
    dependency-version: 8.23.1
    dependency-type: direct:production
    update-type: version-update:semver-minor
  ...


- Bump express from 4.19.2 to 5.3.0 in /indexer ([`09fa3b5`](../../commit/09fa3b5640beedbc51b8b4add3600a699ee1f5e6))

Bumps [express](https://github.com/expressjs/express) from 4.19.2 to 5.3.0.
  - [Release notes](https://github.com/expressjs/express/releases)
  - [Changelog](https://github.com/expressjs/express/blob/master/History.md)
  - [Commits](https://github.com/expressjs/express/compare/4.19.2...v5.3.0)

  ---
  updated-dependencies:
  - dependency-name: express
    dependency-version: 5.3.0
    dependency-type: direct:production
    update-type: version-update:semver-major
  ...


- Bump nock from 14.0.10 to 15.0.7 in /oracle ([`b480e4b`](../../commit/b480e4b84652a4f2170eb2294fbe4c12039fed8b))

Bumps [nock](https://github.com/nock/nock) from 14.0.10 to 15.0.7.
  - [Release notes](https://github.com/nock/nock/releases)
  - [Changelog](https://github.com/nock/nock/blob/main/CHANGELOG.md)
  - [Commits](https://github.com/nock/nock/compare/v14.0.10...v15.0.7)

  ---
  updated-dependencies:
  - dependency-name: nock
    dependency-version: 15.0.7
    dependency-type: direct:development
    update-type: version-update:semver-major
  ...


- Bump prettier from 3.3.3 to 3.10.3 in /indexer ([`d5edeaa`](../../commit/d5edeaa34e15e6b4065c5e1db299ff0de5ea9cc2))

Bumps [prettier](https://github.com/prettier/prettier) from 3.3.3 to 3.10.3.
  - [Release notes](https://github.com/prettier/prettier/releases)
  - [Changelog](https://github.com/prettier/prettier/blob/main/CHANGELOG.md)
  - [Commits](https://github.com/prettier/prettier/compare/3.3.3...3.10.3)

  ---
  updated-dependencies:
  - dependency-name: prettier
    dependency-version: 3.10.1
    dependency-type: direct:development
    update-type: version-update:semver-minor
  ...


- Bump express-rate-limit from 7.4.0 to 8.7.5 in /indexer ([`8aec9ab`](../../commit/8aec9abab5b4ab2cb6f7e562c9bd98c57b6afb38))

Bumps [express-rate-limit](https://github.com/express-rate-limit/express-rate-limit) from 7.4.0 to 8.7.5.
  - [Release notes](https://github.com/express-rate-limit/express-rate-limit/releases)
  - [Commits](https://github.com/express-rate-limit/express-rate-limit/compare/v7.4.0...v8.7.5)

  ---
  updated-dependencies:
  - dependency-name: express-rate-limit
    dependency-version: 8.7.5
    dependency-type: direct:production
    update-type: version-update:semver-major
  ...


- Bump tsx from 4.19.2 to 4.23.15 in /oracle ([`ea220a6`](../../commit/ea220a610116b50fa36a075450b5b7c53d3c7d04))

Bumps [tsx](https://github.com/privatenumber/tsx) from 4.19.2 to 4.23.15.
  - [Release notes](https://github.com/privatenumber/tsx/releases)
  - [Changelog](https://github.com/privatenumber/tsx/blob/master/release.config.cjs)
  - [Commits](https://github.com/privatenumber/tsx/compare/v4.19.2...v4.23.15)

  ---
  updated-dependencies:
  - dependency-name: tsx
    dependency-version: 4.23.15
    dependency-type: direct:production
    update-type: version-update:semver-minor
  ...


- Bump @eslint/js from 9.9.0 to 10.0.1 in /indexer ([`acc4ca9`](../../commit/acc4ca9c5a787ece7ecb745e890bea3fcdbfc0f0))

Bumps [@eslint/js](https://github.com/eslint/eslint/tree/HEAD/packages/js) from 9.9.0 to 10.0.1.
  - [Release notes](https://github.com/eslint/eslint/releases)
  - [Commits](https://github.com/eslint/eslint/commits/v10.0.1/packages/js)

  ---
  updated-dependencies:
  - dependency-name: "@eslint/js"
    dependency-version: 10.0.1
    dependency-type: direct:development
    update-type: version-update:semver-major
  ...


- Bump lru-cache from 11.5.3 to 11.5.4 in /indexer ([`91c6464`](../../commit/91c64648491baf2cae68522112e6d136c7fed0e1))

Bumps [lru-cache](https://github.com/isaacs/node-lru-cache) from 11.5.3 to 11.5.4.
  - [Release notes](https://github.com/isaacs/node-lru-cache/releases)
  - [Changelog](https://github.com/isaacs/node-lru-cache/blob/main/CHANGELOG.md)
  - [Commits](https://github.com/isaacs/node-lru-cache/compare/v11.5.3...v11.5.4)

  ---
  updated-dependencies:
  - dependency-name: lru-cache
    dependency-version: 11.5.4
    dependency-type: direct:production
    update-type: version-update:semver-patch
  ...


- Bump @types/node from 20.16.11 to 26.6.11 in /oracle ([`635e92b`](../../commit/635e92bd1ff834d5c588364ddd896cee83c9ab12))

Bumps [@types/node](https://github.com/DefinitelyTyped/DefinitelyTyped/tree/HEAD/types/node) from 20.16.11 to 26.6.11.
  - [Release notes](https://github.com/DefinitelyTyped/DefinitelyTyped/releases)
  - [Commits](https://github.com/DefinitelyTyped/DefinitelyTyped/commits/HEAD/types/node)

  ---
  updated-dependencies:
  - dependency-name: "@types/node"
    dependency-version: 26.6.11
    dependency-type: direct:development
    update-type: version-update:semver-major
  ...


- Bump eslint from 9.9.0 to 10.15.0 in /indexer ([`a3de221`](../../commit/a3de221928d8280f0f4fabce59bdef9072ca01a4))

Bumps [eslint](https://github.com/eslint/eslint) from 9.9.0 to 10.15.0.
  - [Release notes](https://github.com/eslint/eslint/releases)
  - [Commits](https://github.com/eslint/eslint/compare/v9.9.0...v10.15.0)

  ---
  updated-dependencies:
  - dependency-name: eslint
    dependency-version: 10.15.0
    dependency-type: direct:development
    update-type: version-update:semver-major
  ...


- Bump @stellar/stellar-sdk from 12.3.0 to 17.4.0 in /indexer ([`ec89a6a`](../../commit/ec89a6a95c4b4c5d28321ff742ccf36a6542ad91))

Bumps [@stellar/stellar-sdk](https://github.com/stellar/js-stellar-sdk) from 12.3.0 to 17.4.0.
  - [Release notes](https://github.com/stellar/js-stellar-sdk/releases)
  - [Changelog](https://github.com/stellar/js-stellar-sdk/blob/main/CHANGELOG.md)
  - [Commits](https://github.com/stellar/js-stellar-sdk/compare/v12.3.0...v17.4.0)

  ---
  updated-dependencies:
  - dependency-name: "@stellar/stellar-sdk"
    dependency-version: 17.4.0
    dependency-type: direct:production
    update-type: version-update:semver-major
  ...


- Bump pg from 8.12.0 to 8.23.1 in /indexer ([`a630165`](../../commit/a630165345d6b7cd8c55f1633ed0ce24b80c61d1))

Bumps [pg](https://github.com/brianc/node-postgres/tree/HEAD/packages/pg) from 8.12.0 to 8.23.1.
  - [Changelog](https://github.com/brianc/node-postgres/blob/master/CHANGELOG.md)
  - [Commits](https://github.com/brianc/node-postgres/commits/pg@8.23.1/packages/pg)

  ---
  updated-dependencies:
  - dependency-name: pg
    dependency-version: 8.23.1
    dependency-type: direct:production
    update-type: version-update:semver-minor
  ...


- Bump globals from 15.9.0 to 17.14.0 in /indexer ([`79b01e0`](../../commit/79b01e0277334c6f7e2b70addbde760891af6734))

Bumps [globals](https://github.com/sindresorhus/globals) from 15.9.0 to 17.14.0.
  - [Release notes](https://github.com/sindresorhus/globals/releases)
  - [Commits](https://github.com/sindresorhus/globals/compare/v15.9.0...v17.14.0)

  ---
  updated-dependencies:
  - dependency-name: globals
    dependency-version: 17.14.0
    dependency-type: direct:development
    update-type: version-update:semver-major
  ...


- Update soroban-sdk requirement in /contracts/explorer ([`9ba9db7`](../../commit/9ba9db70d55175862fa92772943b0a8d296b2410))

Updates the requirements on [soroban-sdk](https://github.com/stellar/rs-soroban-sdk) to permit the latest version.
  - [Release notes](https://github.com/stellar/rs-soroban-sdk/releases)
  - [Commits](https://github.com/stellar/rs-soroban-sdk/compare/v21.7.7...v29.0.1)

  ---
  updated-dependencies:
  - dependency-name: soroban-sdk
    dependency-version: 29.0.1
    dependency-type: direct:production
  ...


- Bump lru-cache from 11.0.2 to 11.5.3 in /indexer ([`2fa42c0`](../../commit/2fa42c06299cced8f963526102a74712044ed7fd))

Bumps [lru-cache](https://github.com/isaacs/node-lru-cache) from 11.0.2 to 11.5.3.
  - [Changelog](https://github.com/isaacs/node-lru-cache/blob/main/CHANGELOG.md)
  - [Commits](https://github.com/isaacs/node-lru-cache/compare/v11.0.2...v11.5.3)

  ---
  updated-dependencies:
  - dependency-name: lru-cache
    dependency-version: 11.5.3
    dependency-type: direct:production
    update-type: version-update:semver-minor
  ...



### Contracts/explorer

- Enforce MAX_DESCRIPTION_LEN in submit_event ([`fa73dd0`](../../commit/fa73dd0aa7215a5fa8db77b0ee56909b6f076555))


### Indexer

- Treat 'function not found' as missing in validateSep41 ([`8c3d338`](../../commit/8c3d338dafb16a53a8035b1db346a5ea28bc3723))


### Infra

- Add automated zero-downtime secret rotation script and runbook (closes [#1020](../../issues/1020)) ([`dcc7b91`](../../commit/dcc7b91081a165d1e7a81fdabf61a537f264b747))

- Add TLS certificate expiry monitoring script and cron workflow ([#1017](../../issues/1017)) ([`f91c0b4`](../../commit/f91c0b47821bf166868a07a14793b90f399cd3e5))

- Add scripts/check-tls-expiry.sh:
      Bash script that checks TLS cert expiry for one or more HOST:PORT endpoints
      Defaults to a 15-day warning threshold (WARN_DAYS env var)
      Sends optional alerts via:
        ALERT_WEBHOOK_URL – Slack / Discord / generic webhook
        NOTIFY_EMAIL      – e-mail via the local 'mail' command
      Exits non-zero if any certificate is expired or expires within WARN_DAYS

  - Add .github/workflows/tls-monitor.yml:
      Runs daily at 07:00 UTC via cron
      Also dispatchable manually (workflow_dispatch) with an optional hosts override
      Reads endpoint list from repository variable TLS_HOSTS (Settings > Variables)
      Reads ALERT_WEBHOOK_URL and NOTIFY_EMAIL from repository secrets
      Prints actionable error annotations when a cert is about to expire
      Includes reminder to configure certbot renew on the production host

  Closes [#1017](../../issues/1017)



### Security

- Block wildcard credential reflection and escape CORS regex ([`f7995c2`](../../commit/f7995c23bb5d59ccf61a9fc2ed981f4c9d3c0f03))

Closes [#1296](../../issues/1296), Closes [#1297](../../issues/1297), Closes [#1298](../../issues/1298), Closes [#1299](../../issues/1299)


- Add deployment SBOM and provenance ([#1393](../../issues/1393)) ([`90d2fe7`](../../commit/90d2fe71320e6fedfc85b995f583b660bdd7f278))

Closes [#1393](../../issues/1393)


- Audit and harden remediation scripts under scripts/remediation/ ([`329de1c`](../../commit/329de1ccaa0dc51fdfb571e0e82cbfc780847358))

Add four hardened operational scripts with --dry-run, Mainnet guard, structured
  audit logging, and strict input validation. All four pass shellcheck 0.10.0
  with zero warnings.

  scripts/remediation/rebuild_leaderboard.sh
    - Refreshes the leaderboard materialized view via REFRESH MATERIALIZED VIEW
      CONCURRENTLY.
    - Validates DATABASE_URL is set before touching the database.
    - Mainnet guard: exits with an error when NETWORK_PASSPHRASE matches the
      public-network passphrase unless --confirm-mainnet is passed.
    - --dry-run prints the SQL that would run without executing psql.
    - Structured audit lines written to stdout and optionally to $AUDIT_LOG.

  scripts/remediation/resolve_stuck_market.sh
    - Manually resolves a stuck prediction market to yes / no / void.
    - --market-id validated against ^[A-Za-z0-9_-]+$ before interpolation into
      SQL to prevent injection (psql parameterised queries cannot be used from
      shell; both values also pass a strict allow-list check).
    - --outcome validated to exactly one of: yes, no, void.
    - Same Mainnet guard, --dry-run, and audit pattern.

  scripts/remediation/restart_indexer.sh
    - Issues kubectl rollout restart deployment/pero-indexer then waits for
      the rollout to succeed within a 120 s timeout.
    - --namespace validated against RFC 1123 label rules.
    - Mainnet detected via NETWORK_PASSPHRASE or a kube-context name that
      contains 'prod' or 'mainnet' (case-insensitive).
    - --dry-run prints both kubectl commands without running them.
    - Gracefully skips the kubectl availability check when in --dry-run mode.

  scripts/remediation/switch_rpc_provider.sh
    - Patches the SOROBAN_RPC_URL key in the pero-config ConfigMap, then
      restarts the indexer deployment so it picks up the new endpoint.
    - --rpc-url validated to start with https:// or http://.
    - Three-step execution: patch ConfigMap → rollout restart → wait for
      healthy rollout; each step records its own audit entry on failure.
    - Same Mainnet, namespace, and --dry-run guards as the other scripts.

  Common patterns across all four scripts:
    - set -euo pipefail at top of every script.
    - log() helper emits ISO-8601 timestamps and optionally appends to $AUDIT_LOG.
    - audit() records operator (id -un), action, and status on start,
      success, failure, and dry-run-complete.
    - --help prints structured usage text to stdout and exits 0.
    - Unknown arguments exit 1 with a 'use --help' message.

  Closes [#1394](../../issues/1394)


- Implement circuit breaker, hot-wallet monitoring, signatures, and auth hardening (Closes [#1125](../../issues/1125), Closes [#1126](../../issues/1126), Closes [#1127](../../issues/1127), Closes [#1128](../../issues/1128)) ([`b23878c`](../../commit/b23878c288437955841523b1ffce7e9a5ea16766))

- Add input sanitization and length limits on market fields ([#1031](../../issues/1031)) ([`2e08a8a`](../../commit/2e08a8a0490b6f195126cac09f532324cd2e9226))

- Conduct formal invariant audit for contract balance vs betting pool and fees ([#1029](../../issues/1029)) ([`9fa74ba`](../../commit/9fa74ba8e5deaf5a707e5604fc91422f18096579))

- Implement CORS and security headers policy (CSP, HSTS, X-Frame-Options) ([#1032](../../issues/1032)) ([`62bdf45`](../../commit/62bdf450f99204761e6218b770a647f4c488c8d1))

- Add slippage protection for user bets placed during rapid odds fluctuations ([#1033](../../issues/1033)) ([`b995e72`](../../commit/b995e72c0bec4bae057aa5201919628bfa286c1f))

- Block destructive SQL statements from merging into main ([`69d7254`](../../commit/69d72548e1056b5f84ad6853c97e029e87a5c15f))


### Simple

- Batch fix 4 issues ([`a77c28d`](../../commit/a77c28d1f72875396d5aa7eaab07a8ec3d33ad33))

- Batch fix 3 issues ([`56b9c14`](../../commit/56b9c14da5ba4eda35acbc4fd687ede84a726c14))

- Batch fix 4 issues ([`b105bd0`](../../commit/b105bd0f4acb84011d9a34d5e4133e1bb4919b30))

- Batch fix 2 issues ([`390edc7`](../../commit/390edc779477f721026317308d512239d695f4bc))



