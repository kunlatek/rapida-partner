# Changelog

## 10.16.0

### ✨ Código sequencial por agrupador: `IFormInput.sequence`

Mudança aditiva (rapida-partner#135; gerador em rapida-code-generator#395 e gate em rapida-projects#344). Sem o campo novo, o `rapidaObject.json` não muda (conferido byte a byte sobre `movieBackoffice`, `movieStore` e `movieReferral`).

- `IFormInput.sequence` (`IFieldSequence`, em `src/interfaces/field-sequence.interface.ts`): `format` (obrigatório; precisa trazer `{nº}` ou `{nº:N}`, e aceita `{campo}`, `{campo.relacionado}` e `{ano}`), `countsWithin` (campo que define o grupo; sem ele, o grupo é o workspace), `restartsEvery: "year"` e `startsAt` (inteiro a partir de 0; padrão 1).
- Só vale em input de texto (`text`, `char`, `nchar`, `varchar`, `varchar2` e `nvarchar`): `form-input.ref.json` recusa `sequence` nos demais `dataType`. Em elementos que não são `input`, o campo continua sendo ignorado, como qualquer chave desconhecida.
- `field-sequence.ref.json` novo, ligado a `form-input.ref.json`.
- O comentário da interface documenta o que o gerador deve fazer: campo desabilitado na tela, com o código aparecendo depois de salvar; o backend atribui o número no `create` com contador atômico, sem repetir mesmo com exclusão ou criação simultânea; o valor enviado pelo cliente é ignorado; o código não muda no `update`. A conferência de que os campos citados em `format` e `countsWithin` existem no form fica no gerador.

## 10.15.0

### ✨ Validações entre campos e entre registros: `notBefore`, `noOverlap` e `sumAtMost`

Mudança aditiva (rapida-partner#134; gerador em rapida-code-generator#394 e gate em rapida-projects#343). Sem os campos novos, o `rapidaObject.json` não muda (conferido byte a byte sobre `movieBackoffice`, `movieStore` e `movieReferral`).

- `IFormDatePicker.notBefore`: nome de outro campo de data do mesmo form; esta data não pode ser anterior a ele. `form-one-of.ref.json` recusa `notBefore` em qualquer elemento que não seja `datepicker`. `notAfter` não entra: nenhum caso do acervo pede, e o `minDate`/`maxDate` já cobrem datas fixas.
- `IContractRequest.validations` (`IRecordValidation[]`, em `src/interfaces/record-validation.interface.ts`), ao lado de `uniqueConstraints`. Cada item traz exatamente uma validação, com `message` opcional (`TTranslatable`):
  - `noOverlap`: `start`, `end` e `sameValueIn` opcional; vigências do mesmo grupo não se cruzam, e fim vazio = em aberto;
  - `sumAtMost`: `field`, `max`, `sameValueIn` e `when` opcionais; a soma do campo no grupo, mais o valor novo, não passa de `max`. `when` reaproveita `IConditionElement[]`, a mesma forma de `calculated.when` (rapida-partner#128).
- `record-validation.ref.json` novo, ligado a `form-contract.ref.json`.
- O comentário da interface documenta o que o gerador deve fazer: o grupo é sempre dentro do workspace; registros excluídos não contam; `sumAtMost` soma sem o próprio registro; a API recusa com 400 e a `message`, avaliando no `create` e no `update` o corpo somado ao registro salvo; a tela mostra o mesmo aviso. A conferência de que os campos citados existem no form fica no gerador.

## 10.14.0

### ✨ Ciclo de vida do registro: `IForm.statusFlow`

Mudança aditiva (rapida-partner#133; gerador em rapida-code-generator#393 e gate em rapida-projects#342). Sem o campo novo, o `rapidaObject.json` não muda (conferido byte a byte sobre `movieBackoffice`, `movieStore` e `movieReferral`).

- `IForm.statusFlow` (`IStatusFlow`, em `src/interfaces/status-flow.interface.ts`): `field` (campo da situação) e, ao menos, uma entre `startsAt` (situação inicial), `moves` (situação de origem → destinos permitidos), `requires` (`enteringAny`, `fields`, `message` e `when` opcionais), `lockedIn` (situações em que o registro não muda nem é excluído) e `systemOnly` (campos que só o sistema escreve). As cinco partes são independentes; sem `moves`, qualquer transição vale.
- `when` de `requires` reaproveita `IConditionElement[]`, a mesma forma de `calculated.when` (rapida-partner#128), em vez de um texto novo. `message` é `TTranslatable`.
- `status-flow.ref.json` novo, ligado a `form.ref.json`; recusa `moves` vazio ou com origem sem destino, `requires` sem `enteringAny` ou `fields`, `lockedIn` e `systemOnly` vazios e chaves desconhecidas.
- O comentário da interface documenta o que o gerador deve fazer: a API recusa transição fora de `moves` e entrada sem os campos de `requires` com 400 e a `message`; `update`/`delete` em `lockedIn` respondem 409; campos `systemOnly` vindos do cliente são descartados; a tela e o kanban só oferecem as transições válidas e desabilitam o form em `lockedIn`. A conferência de que as situações existem nas opções do campo e de que os campos citados existem no form fica no gerador.

## 10.13.0

### ✨ Papéis e permissões por módulo declarados no IProject

Mudança aditiva (issue #127, frente "camada para não técnicos" de rapida-code-generator#385). Sem `roles` e sem `permissions`, o `rapidaObject.json` não muda (conferido byte a byte sobre `movieBackoffice`, `movieStore` e `movieReferral`). Decisões de produto de 29/12/2026: o IProject manda (na subida, os papéis declarados sobrescrevem os de mesmo nome em todos os workspaces, inclusive nos existentes; papéis criados na tela e não declarados continuam, e as atribuições aos usuários não mudam), os papéis ficam no projeto e o acesso no módulo, e todo projeto com `flows.permission` passa a declarar `DEFAULT_PROJECT_ROLES`.

- `IProject.roles` (`IProjectRole`): `name`, `label`, `description`, `assignToCreator`, `access` (`"all"`, `"write"`, `"read"`, `"none"` ou lista de ações) e `systemAccess` (acesso aos módulos de sistema e de operação, pela chave; ausente vale `access`).
- `IModule.permissions` (`IModulePermission`): ajusta o acesso de um papel nas entidades do módulo, com exceção opcional por entidade (`entities`, chave em kebab-case).
- `DEFAULT_PROJECT_ROLES` (`src/utils/project-roles.ts`): reproduz exatamente os quatro papéis de hoje (`owner`, `user`, `editor`, `manager`), inclusive quem é dado ao criador.
- `project.schema.json`, `module.ref.json` e os novos `project-role.ref.json`, `module-permission.ref.json` e `role-access.ref.json` aceitam as formas novas.
- `index.ts` (`assertProjectRoles`) recusa: `roles` sem `flows.permission`; nomes repetidos ou vazios; `owner` ou `user` ausentes (o runtime os protege); `IModule.permissions` sem `roles`; papel inexistente em `IModule.permissions[].role`, `recordScope.bypassRoles` e `recipients.role` (notificações e lembretes); entidade que não existe nos contratos do módulo.
- A versão entrega a tipagem e a validação. A semente e a sincronização na subida vêm no gerador (rapida-code-generator#399) e a declaração nos projetos em rapida-projects#356.

## 10.12.0

### ✨ Adicionais da assinatura cobrados por unidade

Mudança aditiva (issue #157): sem `plan.addOns`, o valor do plano e o código gerado não mudam.

- `IWorkspacePlan.addOns?: IPlanAddOn[]`: adicional com `key` única, `name`, `pluralName`, `price` (mensal e anual, por unidade) e `trialQuantity?` (unidades sem cobrança no teste, padrão 0).
- `calculatePlan` aceita um 5º argumento opcional com a quantidade por `key` e devolve `addOns` e `addOnsAmount`.
- A montagem recusa chave de adicional repetida.

## 10.11.0

### ✨ `defaultValue` em `IFormSelect`

Mudança aditiva (issue #153). O tipo estava atrás do uso real: o gerador já lê `defaultValue` de qualquer element e quatro selects do `rapida-projects` o declaram (o `tsc` os recusava com TS2353). `rapidaObject.json` de `movieBackoffice` fica idêntico byte a byte; `movieStore` e `movieReferral` continuam válidos no schema.

- `IFormSelect.defaultValue?: string | number | boolean | (string | number | boolean)[]`: valor inicial ao criar o registro (uma lista com `isMultiple`).
- `form-select.ref.json` aceita a propriedade; teste em `form-select-dependent-options.test.ts`.

## 10.10.0

### ✨ Identidade do app do entregador e webhook de despacho da loja

Mudança aditiva (issue #154, pré-requisito de rapida-code-generator#374). Os campos novos são opcionais: projetos sem o app do entregador não mudam, e `rapidaObject.json` de `movieBackoffice`, `movieStore` e `movieReferral` fica idêntico byte a byte.

- `IProjectCourier.signing` (`ICourierSigningIdentity`, mesmo formato de `ISellerServiceAuth`): issuer, audience, chave privada RSA de `constants/secrets` e `keyId`. Com ela, o backend do entregador emite o JWT RS256 dos usuários do app (cadastro próprio, com o código do convite), publica o JWKS e assina o que manda à loja.
- `IMarketplace.courierApp` (`ICourierApp`, novo `src/interfaces/courier-app.interface.ts`), na loja com a funcionalidade `courierDelivery`: `baseUrl` do backend do entregador (webhook de despacho), emissor aceito nas rotas do entregador da loja (`issuer`, `jwksUri`, `audience`, `algorithms?`, formato de `ITrustedCaller`) e `serviceAuth?`, a identidade com que a loja assina o webhook. Sem `serviceAuth`, vale `sellerServiceAuth`.
- Validação nova (`assertCourierApp`): `courierApp` exige `serviceAuth` ou `sellerServiceAuth` no mesmo ambiente ativo.
- O backend do entregador aceita o webhook da loja por `IBackend.trustedCallers`, que já existia.
- Schemas: `backend.ref.json` (`marketplace.courierApp`) e `project.schema.json` (`courier.signing`). Cobertura em `courier-delivery.test.ts` e `courier-references.test.ts`.

## 10.9.1

### 📝 Convenção dos textos legíveis em JSDoc

Só comentários (JSDoc); nenhum tipo nem schema muda. Sem projeto afetado em `rapida-projects` e `rapidaObject.json` de `movieBackoffice`, `movieStore` e `movieReferral` idêntico byte a byte. Issue #126.

- `IBusinessRule`: `rule.description` e `subrules[].description` são uma frase de negócio, sem nome de campo técnico, endpoint, fórmula com identificadores nem tag de XML; o detalhe técnico vai em `implementation.details`.
- `IForm.userStory`, `IList.userStory` e `IKanban.userStory`: propósito da tela, mostrado no documento funcional. `IList.description` é exibida na tela e também entra no documento (sem ela, o documento usa o `userStory` e, só se ele faltar, deduz o propósito do form relacionado).
- `elementDescription` (todos os `form-*.interface.ts`): ajuda do campo, mostrada ao usuário e no documento.

## 10.9.0

### ✨ Diagnóstico da validação legível por máquina, com todos os erros, sugestão e saída JSON

Mudança aditiva (Fase P1 de rapida-code-generator#388, issue #129). Sem mudança nos tipos da DSL; `rapidaObject.json` de `movieBackoffice`, `movieStore` e `movieReferral` idêntico byte a byte.

- `validateProjectJson` passa a validar com `allErrors` e a imprimir um diagnóstico legível por erro real, em vez da lista crua do ajv. Antes, em `oneOf` sem `allErrors`, um erro escondia os outros (o `label` ausente de `elements[1]` não aparecia quando `elements[0].type` era inválido).
- Em `oneOf`/`anyOf` com discriminador (`type` do element, `componentType`), só o ramo do valor declarado é reportado. Valor fora de todos os ramos vira um diagnóstico único com os valores aceitos (`expected`) e o mais próximo (`suggestion`).
- Novos exports em `src/utils/json.ts`: `validateProjectJsonDiagnostics` e o tipo `IValidationDiagnostic` (`severity`, `code`, `path`, `readablePath` com os ids de módulo e componente, `message`, `expected`, `received`, `suggestion`). Detalhes em `src/utils/validation-diagnostics.ts`.
- `bun index.ts <projeto> <saída> --report <arquivo.json>` grava `{ valid, errors[], warnings[] }`, com os avisos de `check*References` no mesmo formato. O código de saída e o resumo no console continuam.
- Custo: o ajv com `allErrors` e `verbose` leva cerca de 15% a mais para compilar e validar o maior projeto montável (`movieBackoffice`, 2,6 MB de JSON: ~770 ms → ~900 ms).
- Os testes de `specialDates` (`store-settings.test.ts`) passam a conferir o caminho legível do diagnóstico no lugar do texto cru do ajv.

## 10.4.0

### ✨ Campo calculado por fórmula em `numeric` e `datepicker`

Mudança aditiva (rapida-partner#128; gerador em rapida-code-generator#386 e gate em rapida-projects#345). Sem o campo novo, o `rapidaObject.json` não muda (conferido byte a byte sobre `movieBackoffice`, `movieStore` e `movieReferral`).

- `IFormNumericInput.calculated` e `IFormDatePicker.calculated` (`ICalculatedField`, em `src/interfaces/calculated-field.interface.ts`): `formula` (texto numa gramática fechada: nomes de campos do form, números, `+ - * /`, parênteses, `soma(<campo array>, <expressão>)` e, no datepicker, `<campo de data> + N dias`), `when` opcional e `onlyWhenEmpty` opcional.
- `when` reaproveita `IConditionElement[]` (o mesmo formato de `conditions`), em vez de um texto novo: o schema valida a forma e o gerador não precisa de uma segunda gramática. Decisão técnica desta entrega, registrada na issue.
- `calculated-field.ref.json` novo, ligado a `form-numeric.ref.json` e `form-datepicker.ref.json`. `form-one-of.ref.json` recusa `calculated` em qualquer elemento que não seja `numeric` ou `datepicker`.
- O comentário da interface documenta o que o gerador deve fazer: campo desabilitado e recalculado ao vivo na tela; backend recalcula ao criar e ao editar, ignorando o valor do cliente. A conferência de que os nomes da fórmula existem no form fica no gerador.
- A versão entrega só a tipagem e a validação de forma.

## 10.2.1

### 📝 Guia da DSL para IA escrever `IProject`

Mudança só de documentação e teste (kunlatek/rapida-partner#131, Fase P3 de kunlatek/rapida-code-generator#388). Nenhuma interface, schema ou `index.ts` muda: `rapidaObject.json` de `movieBackoffice` idêntico byte a byte antes e depois.

- Novo `docs/llm-guide.md`: modelo mental (`IProject` → `modules` → `components` → `elements` → `contracts`), tabela do que o gerador suporta (da matriz `src/utils/support-matrix.ts`, com experimentais marcados), receita mínima de backoffice (autenticação, permissão, form, lista e autocomplete por `optionsApi`), convenções e como ler o diagnóstico da montagem.
- O guia entra no pacote npm (`files` ganha `docs/llm-guide.md`) e o README aponta para ele.
- `prompt.md` removido: era um pedido antigo para gerar cards de kanban em outro projeto (`rapida-v`), com caminho absoluto de outra máquina, e não descrevia a DSL.
- Teste novo `src/utils/llm-guide.test.ts`: extrai os blocos `json schema=<arquivo>` do guia e valida cada um contra o schema do pacote (a receita inteira contra `project.schema.json`), prova que um valor removido do contrato (`uiKit: "material"`, `provider: "postgresql"`, `skeleton: "socialNetwork"`) faz a receita falhar e confere que o guia cita todos os valores da matriz de suporte.
- A receita declara o que o gerador exige mesmo sem uso: `flows.profiles` (`personProfile` e `companyProfile`), `/api/v1` em `apiBaseUrl` e `baseUrl` e `backend.storage` (`gcs`); o teste confere os três. A seção da receita avisa que o exemplo `movieBackoffice.ts` precisa dos arquivos de `src/constants/secrets`, que não estão no git nem no npm.

## 10.2.0

### ✨ `IE2e.moduleId` opcional: sem ele, o e2e cobre todos os módulos

Mudança aditiva (kunlatek/rapida-partner#132, Fase P4 de kunlatek/rapida-code-generator#388). Nenhum projeto existente muda: nenhum projeto do acervo liga o `e2e` (está comentado em `movieBackoffice`), e `rapidaObject.json` de `movieBackoffice` fica idêntico byte a byte antes e depois.

- `IE2e.moduleId` passa a `moduleId?: string` (`src/interfaces/e2e.interface.ts`) e sai de `required` em `src/schemas/e2e.ref.json`. `e2e: { framework: "playwright" }` monta e valida. Com `moduleId`, o comportamento é o de hoje.
- O comentário do tipo diz o que a ausência significa: o gerador cobre todos os módulos do projeto. Quem passa a gerar specs de todos os módulos é a kunlatek/rapida-code-generator#389; até lá, um projeto sem `moduleId` monta e valida, mas o gerador ainda não cobre mais de um módulo.
- Teste novo `src/schemas/e2e-module-id.test.ts` (tipo, schema do e2e e `IProject`). A igualdade entre a união `framework` e o `enum` do schema já está em `src/utils/support-matrix.test.ts` (#125).

## 10.1.0

### ✨ Elemento de ponto no mapa (`mapPoint`)

Mudança aditiva (kunlatek/rapida-partner#124, Fase 3 de kunlatek/rapida-code-generator#320, decisão humana de 29/12/2026 na #373). Nenhum projeto existente muda: `rapidaObject.json` de `movieBackoffice`, `movieStore` e `movieReferral` idêntico byte a byte antes e depois.

- Novo elemento de form `IFormMapPoint` (`type: "mapPoint"`, `src/interfaces/form-map-point.interface.ts`), com `src/schemas/form-map-point.ref.json` ligado a `form-one-of.ref.json` (vale no nível de cima do form e dentro de `fieldset`, `tab` e `array`) e à união `IFormElement`. Campos: `name`, `label`, `tooltip`, `isDisabled`, `isDisabledOnUpdate`, `isHidden`, `isRequired`, `conditions`, `businessRules`, `todo`, `elementDescription` e `space`. O schema recusa chave desconhecida.
- O valor que o elemento guarda no campo `name` é `{ latitude, longitude }` (`IMapPointValue`, o mesmo formato de `IStoreSettings.location`). Na configuração da loja, o elemento com `name: "location"` preenche `IStoreSettings.location` (documentado em `IStoreSettings`).
- O gerador ainda não desenha o elemento: a entrega dele (mapa com Leaflet/OpenStreetMap, sem chave) é a kunlatek/rapida-code-generator#380. Até lá, um form que use `mapPoint` monta e valida, mas o gerador não o renderiza.
- Teste novo `src/schemas/form-map-point.test.ts`.

## 10.0.0

### ⚠️ Contrato restrito ao que o gerador entrega

Breaking change (kunlatek/rapida-partner#125, ponto 4 da avaliação de produto de 29/12/2026; decisão humana: valores inexistentes saem, parciais ficam como experimentais com aviso, em andamento ficam sem aviso). O contrato prometia tecnologias que o `rapida-code-generator` não implementa: umas falhavam depois de o frontend já estar escrito, outras eram ignoradas em silêncio (`uiKit: "material"` saía Flowbite, `storage.provider: "azure"` virava armazenamento local). `rapidaObject.json` de `movieBackoffice`, `movieStore` e `movieReferral` idêntico byte a byte antes e depois.

**Saíram do tipo e do JSON Schema** (um `IProject` que os use falha no `tsc` e na validação):

- `IFrontend.framework`: `flutter`, `react`, `svelte`, `vue`.
- `IFrontend.uiKit`: `antdesign`, `bootstrap`, `material` (continua obrigatório, só `"flowbite"`).
- `IBackend.framework` e `backendComplementaryCode.framework`: `functions`, `lambda`, `laravel`, `dotnet`.
- `frontendComplementaryCode.framework`: `flutter`, `react`, `svelte`, `vue`.
- `IDatabase.provider`: `mariadb`, `oracle`, `postgresql`, `mysql`, `sqlite`, `sqlserver` (continua obrigatório, só `"mongodb"`).
- `IStorage.provider`: `azure`.
- `IPaymentGateway.provider`: `pagSeguro`, `unionPay` (o schema agora também restringe a `mercadoPago` e `asaas`).
- `IE2e.framework`: `cypress`, `webdriverio`.
- `IProject.skeleton`: `socialNetwork`.
- `deepseekIntegration.service`: `embedding`, `custom`; `openaiIntegration.service`: `embedding`, `custom`, `cost`; `mongodbIntegration.service`: `embedding`, `custom`, `chat`.
- `IFrontendFrameworkStructure`, `IBackendFrameworkStructure`, os dois `*-framework-structure.schema.json` e os caminhos de `src/utils/path.ts` (código morto, sem consumidor).

**Experimentais** (continuam aceitos; a montagem imprime `Aviso:` dizendo o que o gerador não entrega, sem falhar):

- `IFrontend.framework: "reactnative"` e `frontendComplementaryCode.framework: "reactnative"`.
- `skeleton: "marketplace" | "service" | "landingPage"` e `IBackend.service`.
- `IStorage.provider: "s3"` (o upload gerado usa o armazenamento local).
- `aiAgentConfig.infrastructure.messengers: ["telegram"]`.
- `IForm.sendMessage` (o gerador não lê o campo).

**Em andamento, sem aviso:** `skeleton: "courier"` e `IPaymentGateway.provider: "asaas"`.

**Novo:** `src/utils/support-matrix.ts` exporta `supportMatrix` (`supported`, `experimental` com o motivo e `inProgress` por campo), `acceptedValues` e `checkSupportMatrix`. Fica fora de `src/constants` para ir no pacote npm. É a fonte dos avisos da montagem e o que o gerador e o formulário de cadastro de projetos podem consumir. O teste `support-matrix.test.ts` garante que cada união do TypeScript e cada `enum` do schema são iguais à matriz (fecha o N2 de `docs/architecture-review-2026-11-16.md` para estes campos).

**Migração:**

| Valor removido | Troque por |
|---|---|
| `framework` do frontend `flutter`, `react`, `svelte`, `vue` | `angular` (ou `reactnative` para app móvel, experimental) |
| `uiKit` `antdesign`, `bootstrap`, `material` | `flowbite` |
| `framework` do backend `functions`, `lambda`, `laravel`, `dotnet` | `nest` |
| `database.provider` `mariadb`, `oracle`, `postgresql`, `mysql`, `sqlite`, `sqlserver` | `mongodb` |
| `storage.provider` `azure` | `gcs` (ou `s3`, experimental) |
| `paymentGateways[].provider` `pagSeguro`, `unionPay` | `mercadoPago` (ou `asaas`) |
| `e2e.framework` `cypress`, `webdriverio` | `playwright` |
| `skeleton` `socialNetwork` | sem equivalente: use `landingPage` (experimental) ou remova |
| `service` das integrações de IA que saíram | sem equivalente: remover o bloco |
| `frontendComplementaryCode.framework` / `backendComplementaryCode.framework` removidos | `angular` / `nest`, ou remover o código complementar |
| `IFrontendFrameworkStructure`, `IBackendFrameworkStructure` | sem equivalente: remover o import |

No acervo `rapida-projects`, só 4 arquivos legados (que já não carregam na `main`) usam valores removidos. A atualização do acervo está em kunlatek/rapida-projects#328 e a falha antecipada no gerador em kunlatek/rapida-code-generator#384.

## 9.14.1

### 🐛 Mercado Pago recusado junto do Asaas em multiStore, mesmo sem paymentSplit

Correção (sobra não bloqueante da review da #118, issue #122). Sem projeto afetado em `rapida-projects` e `rapidaObject.json` de `movieBackoffice`, `movieStore` e `movieReferral` idêntico byte a byte.

- `index.ts` (`assertStorePaymentSplit`) recusa, em ambiente ativo, `marketplace.multiStore` com os gateways `asaas` e `mercadoPago` em `paymentGateways`, com ou sem `paymentSplit`: o Mercado Pago usa um único token e não divide o pagamento entre as lojas.
- As demais regras de `paymentSplit` não mudam.

## 9.14.0

### ✨ Pagamento antecipado com divisão por loja no Asaas

Mudança aditiva (Fase 2 de rapida-code-generator#320). Sem os campos novos, o `rapidaObject.json` não muda (conferido byte a byte sobre `movieBackoffice`, `movieStore` e `movieReferral`). Decisões de produto de 28/12/2026: sem comissão da plataforma, taxa do Asaas paga pela loja, estorno decidido pela loja até o início do preparo, Mercado Pago fora das lojas do marketplace.

- `IPaymentGateway.provider` aceita `"asaas"`.
- `IMarketplace.paymentSplit` (`IMarketplacePaymentSplit`): `provider: "asaas"`, `feePayer: "store"` e `refund: { decidedBy: "store", until: "preparing" }`. Não há campo de comissão. Os valores são literais de propósito: só o que foi decidido é aceito.
- `IWorkspaceSignup.storePaymentAccount` (`IStorePaymentAccount`): pede a criação da subconta de pagamento da empresa no cadastro. Fica no projeto do backoffice; a loja e o cadastro são projetos diferentes no Gustumo.
- `backend.ref.json` e `project.schema.json` aceitam as formas novas.
- `index.ts` recusa `paymentSplit` sem `multiStore`, sem `backend.asaas` ou sem o gateway `asaas`, e com `mercadoPago` junto (um único token, sem divisão). Recusa também `storePaymentAccount` sem `backend.asaas`.
- A versão entrega a tipagem e a validação. A divisão, a subconta e o estorno vêm no gerador (rapida-code-generator#372) e a ligação no Gustumo em rapida-projects#308.

## 9.13.0

### ✨ Entregador: skeleton, localização e raio da loja e código de entrega

Mudança aditiva (Fase 3 de rapida-code-generator#320). Sem os campos novos, o `rapidaObject.json` não muda (conferido byte a byte sobre `movieBackoffice`, `movieStore` e `movieReferral`). Decisões de produto de 28/12/2026: o app é um IProject próprio, o cadastro é só por convite da loja (o mesmo entregador pode ter várias lojas), o alerta é por Web Push, o raio parte das coordenadas da loja, sem aceite a loja é avisada e o código de entrega tem 4 dígitos.

- `IProject.skeleton` aceita `"courier"` e `IProject.courier` (`IProjectCourier`): `storeBaseUrl` (API do backoffice das lojas) e `webPush` (`IWebPushCredentials`, chaves VAPID, de `constants/secrets`).
- `TStoreFeature` ganha `"courierDelivery"`, com o liga e desliga `courierDeliveryEnabled` em `IStoreSettings`.
- `IStoreSettings.location` (`IStoreLocation`: latitude e longitude marcadas no mapa) e `courierSearch` (`IStoreCourierSearch`: `radiusKm` e `acceptTimeoutMinutes`, padrão 10).
- `IStoreOrder` ganha o andamento do entregador (`courierStatus`: `searching`, `unassigned`, `accepted`, `pickedUp`, `delivered`) e `courierId`, `courierName`, `courierDispatchedAt`, `courierAcceptedAt`, `courierPickedUpAt`, `deliveryCode`, `deliveryConfirmedAt` e `deliveryReleasedBy` (quem liberou a entrega sem o código). `TStoreOrderFulfillmentStatus` não muda: o andamento do pedido segue `received → preparing → shipped → delivered → cancelled`.
- `index.ts` recusa `skeleton: "courier"` sem `courier`, `courier` fora desse skeleton e `store` no skeleton `courier`.
- A versão entrega a tipagem e a validação. A loja, o convite e o despacho vêm no gerador (rapida-code-generator#373), o app do entregador em rapida-code-generator#374 e o projeto em rapida-projects#309.

## 9.11.0

### ✨ Portal de lojas com busca por categoria de produto

Mudança aditiva (Fase 1 de rapida-code-generator#320). `publicDirectory: true` continua com o mesmo significado, e sem os campos novos o `rapidaObject.json` não muda.

- `IMarketplace.directory` (`IStoreDirectory`): página principal da plataforma na raiz da loja, com título e descrição traduzíveis e `categorySearch`. Só vale com `multiStore` e sem `defaultStoreSlug`.
- `IWorkspaceSignup.publicDirectory` aceita `boolean | IPublicStoreDirectory`: `categoriesEndpoint`, `productsEndpoint`, `productCategoryField` e, opcional, `sellingSettingsEndpoint`.
- `backend.ref.json` e `project.schema.json` aceitam as novas formas.
- `index.ts` recusa `directory` sem `multiStore`, `directory` com `defaultStoreSlug` e endpoints de `publicDirectory` que não existem em nenhum formulário do projeto.
- A versão entrega a tipagem e a validação. A lista, a busca e a página principal vêm no gerador (rapida-code-generator#321).

## 9.10.0

### ✨ `IProject.description` aceita texto por idioma

Mudança aditiva: `description` passa de `string` a `TTranslatable` (`string | Partial<Record<TLanguage, string>>`). String simples continua valendo como texto em `defaultLanguage`, então projetos existentes compilam e geram o mesmo `rapidaObject.json`. `title` segue `string` (nome da marca).

- `project.schema.json` referencia `translatable.ref.json` em `description`; o mapa por idioma segue intacto no `rapidaObject.json`.
- A versão entrega a tipagem e a validação. O uso no login vem no gerador (rapida-code-generator#297).

## 9.9.0

### ✨ `dataType: "markdown"` em campos de texto

Mudança aditiva: valor novo em `EDataType`. Sem ele, os contratos e o `rapidaObject.json` continuam idênticos (conferido sobre `movieBackoffice`).

- `EDataType.MARKDOWN` (`"markdown"`): campo `input` cujo valor armazenado é markdown puro, ao contrário de `wysiwyg`, que guarda HTML. Não exige `storageConfig`.
- Aceito em `types-datatype.ref.json` e em `form-contract-request.ref.json`.
- A versão entrega a tipagem e a validação. O editor com preview e o suporte em list/detail vêm no gerador.

## 9.8.0

### ✨ Traduções por idioma no código complementar

Mudança aditiva: campo novo e opcional em `frontendComplementaryCode` (regra e subregra de `businessRules`). Sem ele, os contratos e o `rapidaObject.json` continuam idênticos (conferido sobre `movieBackoffice`).

- `translations`: `{ "pt-BR"?, "en-US"?, "es-ES"? }`, cada idioma um mapa de chave com pontos (ex.: `"billing.emit.sending"`) para texto. O gerador mescla em `assets/i18n/<idioma>.json` do frontend gerado.
- Conflito de chave: mesma chave em duas regras só com o mesmo valor; valor diferente (ou diferente do que o template já gera) falha a geração. A regra está documentada em `IComplementaryFile`.
- O schema recusa idioma fora da lista, valor que não seja texto e chave mal formada.
- A versão entrega a tipagem e a validação. A mescla vem no gerador (Fase 0b, rapida-code-generator#281).

## 9.7.0

### ✨ Datas livres sugeridas no datepicker

Mudança aditiva: campo novo e opcional em `IFormDatePicker`. Sem ele, os contratos e o `rapidaObject.json` continuam idênticos (conferido sobre `movieBackoffice`).

- `availableDatesApi` (só em formulários; `endpoint` obrigatório): sugere como atalhos as datas livres que o endpoint devolve (lista `AAAA-MM-DD`). Opcionais: `fromParamName` (padrão `from`), `daysParamName` (padrão `days`), `windowDays` (padrão 60), `excludeCurrentRecordParam` (id do registro em edição), `maxSuggestions` (padrão 14) e `restrictToAvailable` (recusa data fora da lista; padrão `false`).
- A versão entrega a tipagem e a validação. A tela vem no gerador.

## 9.6.0

### ✨ Painel de parâmetros na ação de linha da lista

Mudança aditiva: campo novo e opcional em `IList.callsToActionMenu[].action`. Sem ele, os contratos e o `rapidaObject.json` continuam idênticos (conferido sobre `movieBackoffice`).

- `action.paramsPanel` (`paramsProperty` e `submitEndpoint` obrigatórios): abre abaixo da lista um painel de filtros montado a partir da linha (cada parâmetro da linha traz `paramLabel`, `paramProperty` e `formElement` `input`, `autocomplete` ou `date`) e baixa o arquivo devolvido. Opcionais: `verb` (`post` padrão ou `get`), `autocompleteEndpointProperty`, `titleProperty`, `fileExtension` (padrão `pdf`) e `submitLabel`. `{id}` no endpoint vira o id da linha.
- Correção do schema: `action.request.verb` aceita `hardDelete`, que a interface já declarava e o schema recusava.
- A versão entrega a tipagem e a validação. A tela vem no gerador.

## 9.5.0

### ✨ Ação do botão sobre o registro aberto

Mudança aditiva: campo novo e opcional em `IFormButton`. Sem ele, os contratos e o `rapidaObject.json` continuam idênticos (conferido sobre `movieBackoffice`).

- `IFormButton.recordAction` (com `actionType: "apiRequest"`): `method` e `endpoint` (`{id}` vira o id do registro aberto) obrigatórios; `body` com valores simples, `confirm` (pergunta antes de chamar), `response` (`message`, padrão, mostra o texto devolvido; `download` baixa o arquivo, com `downloadFileName`), `successMessage`, `errorMessage` e `onlyWhenEditing` (padrão `true`).
- O schema recusa método fora da lista, chaves desconhecidas, corpo aninhado e `downloadFileName` sem `response: "download"`.
- A versão entrega a tipagem e a validação. A tela vem no gerador.

## 9.4.0

### ✨ Opções do select derivadas de outro campo

Mudança aditiva: campo novo e opcional em `IFormSelect`. Sem ele, os contratos e o `rapidaObject.json` continuam idênticos (conferido sobre `movieBackoffice`).

- `IFormSelect.optionsDependentOn` (`dependsOn` + uma fonte): opções que mudam conforme o valor de outro campo do mesmo formulário. A fonte é `optionsByValue` (opções fixas por valor do outro campo, ex.: dias de repasse por ciclo) ou `stringListApi` (endpoint que devolve uma lista de textos, ex.: horários livres de uma data; `paramName`, `paramValueFormat` `raw`/`isoDate` e `excludeCurrentRecordParam` opcionais). `clearInvalidValue` (padrão `true`) esvazia o valor que deixou de existir nas opções novas.
- O `select` passa a aceitar exatamente uma fonte entre `options`, `optionsApi` e `optionsDependentOn`; o schema recusa nenhuma, duas ou chaves desconhecidas.
- A versão entrega a tipagem e a validação do schema. A tela vem no gerador. Hoje o gerador também não aplica `optionsApi` em `select` de formulário (só `options` estáticas).

## 9.3.0

### ✨ Limites de duração de arquivo e de intervalo numérico

Mudança aditiva: campos novos e opcionais. Sem eles, os contratos e o `rapidaObject.json` continuam idênticos (conferido sobre `movieBackoffice`).

- `IFormFile.maxDurationSeconds` (número maior que zero): duração máxima, em segundos, de arquivo de vídeo ou áudio.
- `IFormNumericInput.min`, `max` e `step` (`step` maior que zero): intervalo e passo do campo numérico.
- A versão entrega a tipagem e a validação do schema. A aplicação na tela vem no gerador.

## 9.2.0

### ✨ Horário semanal no array

Mudança aditiva: opção nova e opcional em `IFormArray`. Sem ela, o array continua igual.

- `weeklySchedule` (`weekdayFieldName`, `opensAtFieldName`, `closesAtFieldName` e o aviso opcional `emptyNotice`): só de tela, mostra o array como uma semana pronta, com os 7 dias, interruptor aberto/fechado por dia, vários intervalos por dia, copiar horário e resumo.
- O dado salvo não muda: continua a lista de itens do array, um por intervalo. Dia fechado é nenhum item daquele dia.
- A versão entrega a tipagem e a validação do schema. A tela vem no gerador.

## 9.1.0

### ✨ Liga e desliga da entrega

Mudança aditiva: valor novo em `TStoreFeature`. Sem ele, o contrato existente permanece igual.

- Funcionalidade `"delivery"` em `IProjectStore.features`, com o liga e desliga `deliveryEnabled` em `IStoreSettings` (campo ausente vale ligado). O vendedor escolhe entre oferecer entrega, retirada (`"pickup"`) ou as duas.
- Com a funcionalidade, `deliveryAreas` passa a ser opcional: sem nenhuma área, a loja entrega em qualquer endereço sem taxa; com áreas, só nos bairros cadastrados.
- A versão entrega a tipagem e a validação. O comportamento vem no gerador.

## 9.0.0

### 🔥 Fim do frete por CEP

Mudança incompatível com a 8.x: a entrega por bairro (`deliveryAreas`) é o único jeito de cobrar entrega.

- Sai a funcionalidade `"shipping"` de `TStoreFeature` e do `IProjectStore.features` (e o padrão do segmento `retail` deixa de listá-la).
- Saem de `IStoreSettings`: `originZipCode`, `shippingRanges` e o liga e desliga `shippingEnabled`; sai a interface `IStoreShippingRange`. O schema recusa esses campos nos `defaults` da loja.
- `freeShippingAbove` continua e vale para a entrega por bairro.
- Como migrar: troque `"shipping"` por `"districtDelivery"` em `store.features` e troque `originZipCode`/`shippingRanges` em `store.defaults` por `deliveryAreas` (cidade, UF, bairros, taxa e prazo). `deliveryDistricts` e `districtDeliveryEnabled` continuam aceitos só para ler dados já salvos.
- O gerador (rapida-code-generator) deixa de gerar o frete por CEP na mesma entrega.

## 8.45.0

### ✨ Autocomplete que aceita valores digitados

Mudança aditiva: campo opcional. Sem ele, o contrato existente permanece igual.

- `IFormAutocomplete.allowCustomValues?: boolean`: com `isMultiple`, o texto digitado que não está nas opções vira um valor novo, guardado como está (ex.: um bairro que a base não tem). Sem `isMultiple` o campo é recusado na montagem.
- A versão entrega a tipagem e a validação. O comportamento na tela vem no gerador.

## 8.44.0

### ✨ Entrega por cidade e bairro

Mudança aditiva: campo opcional. Sem ele, o contrato existente permanece igual.

- `IStoreSettings.deliveryAreas[]` (`{ city, state, districts, price, deliveryTime? }`): uma linha por cidade atendida, com os bairros dela e a taxa e o prazo que valem para todos. `state` é a UF (duas letras maiúsculas), `districts` tem pelo menos um bairro, e a mesma cidade pode aparecer em mais de uma linha.
- `freeShippingAbove` passa a valer também para a entrega por bairro.
- Obsoletos (`@deprecated`), sem remover, para ler dados já salvos: `deliveryDistricts`, `shippingRanges`, `originZipCode` e `districtDeliveryEnabled` (a entrega por bairro não tem mais liga e desliga; a funcionalidade `districtDelivery` continua em `IProjectStore.features`).
- A funcionalidade `shipping` fica, marcada como obsoleta: movieStore, nodestino e vendoklubo ainda dependem dela até migrarem para a entrega por bairro.
- A versão entrega a tipagem e a validação. A tela e a conferência no pedido vêm no gerador.

## 8.43.0

### ✨ Dado geral de referência

Mudança aditiva: campo opcional. Sem ele, o contrato existente permanece igual.

- `IForm.isSharedReference`: marca a entidade do form como dado geral (países, estados, cidades, bairros). Os registros ficam sem workspace e todo workspace os lê; criar, alterar e excluir só sem workspace (plataforma).
- A versão entrega a tipagem e a validação. O filtro de leitura e a trava de escrita vêm no gerador.

## 8.42.0

### ✨ Datas de exceção no horário da loja

Mudança aditiva: campo opcional. Sem ele, o contrato existente permanece igual.

- `IStoreSettings.specialDates[]` (`{ date, closed?, opensAt?, closesAt? }`): exceção ao horário de funcionamento numa data (AAAA-MM-DD, no fuso da loja). O dia com exceção troca o horário normal; `closed: true` fecha o dia todo; várias linhas na mesma data são vários períodos; fechar antes de abrir atravessa a meia-noite.
- `timeZone` passa a ser documentado como um fuso do Brasil (padrão `America/Sao_Paulo`).
- A versão entrega a tipagem e a validação. A tela e o uso no pedido vêm no gerador.

## 8.41.0

### ✨ Minha assinatura

Mudança aditiva: campo opcional. Sem ele, o contrato existente permanece igual.

- `flows.workspaceSignup.selfService` liga a tela em que o dono do workspace vê a assinatura e age sobre ela.
- `cancellation.at` (`periodEnd`, o padrão, ou `immediate`) e `cancellation.survey` (padrão `true`).
- `planChanges` (padrão `true`): mudar filiais, usuários e ciclo.
- `enforceLimits` (padrão `false`): conferir os limites de usuários e filiais do plano.
- A versão entrega a tipagem e a validação. A tela e as rotas vêm no gerador.

## 8.40.0

### ✨ Portfólio SaaS (N3)

Mudança aditiva: campos opcionais. Sem eles, o contrato existente permanece igual.

- `IProject.saasAdministration.portfolio` (`{ callerId, shares? }`): o N2 libera o contrato de portfólio. `callerId` precisa existir em `trustedCallers` de cada backend ativo. Saúde técnica e custo de infraestrutura sempre vão; `shares` acrescenta `subscribers`, `subscriptionRevenue` e `commission`. Produto híbrido libera os dois últimos, que saem separados.
- `IProject.saasPortfolio.administrations[]` (`id`, `title`, `apiBaseUrl`, `serviceAuth`): no N3, os administrativos consolidados.
- A versão entrega a tipagem e a validação. As rotas `/portfolio/*` e o dashboard do N3 vêm no gerador.

## 8.39.0

### ✨ Monetização por produto

`IProject.monetization` e `saasAdministration.products[].monetization` são opcionais. Sem a chave, o contrato existente permanece igual.

- `models` aceita `subscription`, `commission` ou ambos, sem repetição.
- Com comissão, declare um ou ambos os métodos em `settlementMethods` (`split` e `monthlyInvoice`). Assinatura isolada não aceita esse campo.
- Apenas no N1, inclua `administration.callerId` dentro de `monetization`. O identificador precisa existir em `trustedCallers` de cada backend ativo. Esse acesso independe de `flows.workspaceSignup`. O N2 continua usando o `serviceAuth` do produto.

## 8.38.0

### ✨ Novidades

O campo opcional `IProject.saasAdministration` declara os produtos administrados e o emissor da NFS-e da mensalidade.

- `products` exige pelo menos um produto com `id`, `title` traduzível, `apiBaseUrl` HTTP(S) e `serviceAuth` no formato `ISellerServiceAuth` da loja.
- `billingIssuer.cnpj` identifica o operador sem pontuação. O schema confere o formato, sem calcular os dígitos verificadores.
- A versão entrega a tipagem e a validação. A geração do módulo de assinantes virá em etapa posterior.

## 8.37.0

### ✨ Novidades

Pedido na mesa pelo QR code e cardápio em outros idiomas. Mudança aditiva: campos opcionais.

- `IModule.cashShift.tableOrdering` (`{ storeUrl }`): o backoffice gera um QR code por mesa; o primeiro pedido de cada cliente espera o atendente confirmar e soma na comanda da mesa. `storeUrl` aceita `{slug}` para várias lojas.
- `IMarketplace.tableOrdering` (`boolean`): a loja ganha a tela `/mesa/<código>`, com envio do pedido, consumo e pedido da conta, e passa a aceitar celular de qualquer país.
- `IMarketplace.menuTranslations` (`boolean`): a loja mostra nome e descrição em inglês ou espanhol quando o vendedor preencheu (`nameEnUs`, `nameEsEs`, `descriptionEnUs`, `descriptionEsEs`).
- Sem os campos, o código gerado não muda.

## 8.34.0

### ✨ Novidades

Tela pública de cadastro de empresas. Mudança aditiva: campo opcional.

- `IWorkspaceSignup.page` (`IWorkspaceSignupPage`): `siteUrl`, `termsUrl` e `privacyUrl`, mostrados na tela `/company-signup` do backoffice gerado. Sem o endereço, o link não aparece.

## 8.33.0

### ✨ Novidades

Loja só com pagamento na entrega, sem opção de pagar online. Mudança aditiva: campos opcionais.

- `IProjectStore.payOnDeliveryOnlyLocked` (`boolean`): a loja recebe só na entrega ou na retirada, seja qual for a configuração salva, e o servidor recusa o pedido com pagamento online.
- `IFormSwitch.lockedValue` (`boolean`): switch que mostra sempre esse valor e não pode ser alterado.
- Sem os campos, o código gerado não muda.

Isolamento obrigatório entre workspaces. Mudança aditiva: campo opcional.

- `IProject.flows.strictWorkspaceIsolation` (`boolean`): o backend recusa token sem workspace, os serviços das entidades dão erro em vez de consultar sem filtro e os contratos `anonymous` passam a exigir usuário ou chamador confiável (`trustedCallers`). Na loja, o token de serviço vai em todas as leituras do vendedor.
- **Atenção ao ligar:** quem lia sem login uma rota `anonymous` passa a receber 401.

Cadastro público de empresas com teste, assinatura e ativação da loja, de forma genérica. Mudança aditiva: campos opcionais.

- `IProject.flows.workspaceSignup` (`IWorkspaceSignup`): liga o cadastro de empresas (pessoa jurídica) que viram donas de um workspace. Traz o teste (`trialDays`, padrão 7), o plano único (`plan`: base, filial e usuário extra, mensal e anual, com `includedUsers` padrão 5 somando matriz e filiais), a cobrança (`billing`, hoje `asaas`, com Pix e cartão), lembretes, retenção dos dados e a ativação da loja (`storeActivation`: `baseDomain`, loja em `<domínio>/loja/slug`, nomes reservados, tamanho do endereço e alvará opcional). Requer `authentication`, `permission` e `registration`. Sem a declaração, o código gerado não muda.
- `IBackend.asaas` (`IAsaasCredentials`): `apiKey`, `webhookToken` e `baseUrl` do Asaas. São da empresa que cobra: vão para o `.env` do backend.
- `calculatePlan` (`utils/workspace-plan`): valor do plano por ciclo, com filiais e usuários extras, para a página de preço e o servidor usarem a mesma conta.
- `validateSubdomain`, `normalizeSubdomain` e `finalizeSubdomain` (`utils/store-subdomain`): regras do endereço da loja (3 a 40 caracteres, só `a-z`, `0-9` e hífen, sem hífen no começo, no fim ou repetido, fora dos nomes reservados).
- Schemas de `workspaceSignup` e de `backend.asaas`.

Uma loja para várias empresas (em construção). Mudança aditiva: campo opcional.

- `IMarketplace.multiStore` (`boolean`): a API e o site da loja passam a atender várias empresas, cada uma em `/loja/nome`, com os dados separados. Na primeira subida, os pedidos e favoritos antigos são marcados como da loja de `sellerWorkspaceId`.
- `IMarketplace.defaultStoreSlug` (`string`): endereços antigos, sem `/loja/nome`, levam para esta loja.

## 8.32.0

### ✨ Novidades

Escopo de registro por criador. Mudança aditiva: campo opcional.

- `IModule.recordScope` (`IRecordScope`, em `record-scope.interface.ts`): `{ type: "workspace" | "creator", bypassRoles?: string[] }`. Com `type: "creator"`, cada membro do workspace só lista, lê, altera e exclui os registros das entidades do módulo que ele mesmo criou (`createdBy`), inclusive em somas e agregações. Quem tem o papel `owner` ou um dos papéis de `bypassRoles` continua vendo tudo. Chamadas de `trustedCallers` não são filtradas; rota pública anônima, sem login, não devolve registro nenhum dessas entidades.
- Caso de uso: workspace central com membros convidados que não podem ver os dados uns dos outros (revendedores de um clube de vendas, franqueados, corretores).
- Exige `flows.authentication` e `flows.permission`. Sem o campo (ou com `"workspace"`), o código gerado não muda.
- Schema em `record-scope.ref.json`, referenciado por `module.ref.json`.

## 8.31.0

### 🔥 Removido

A linha da ficha técnica não tem mais unidade própria: a quantidade está sempre na medida para venda (`saleMeasure`) do insumo.

- `IRecipeLine.inputUnit`, `IFormArrayQuantityHint.lineUnitFieldName`, `convertQuantity`, `IRecipeInputInfo` e `IRecipeInputUnit`.
- `recipeCostOf(lines, averageCosts)` recebe o custo médio por insumo e não devolve mais `invalid`. `recipeConsumptionOf(items, recipes)` e `recipeAvailabilityOf(lines, balances)` não recebem mais as unidades.
- **Dados antigos:** linha gravada com `inputUnit` diferente da medida do insumo (ex.: `150` + `g`, insumo em `kg`) precisa ter `inputQuantity` convertida (`0.15`) antes de publicar o backend gerado.

## 8.30.0

### ✨ Novidades

NFC-e na venda do balcão. Mudança aditiva: campo opcional.

- `IModule.cashShift.nfce` (`boolean`): a tela de cobrança do PDV ganha o campo "CPF na nota" (opcional) e, ao concluir a venda, pede a nota fiscal e oferece o cupom. Se a emissão falhar, a venda continua feita e a tela avisa, com a opção de tentar de novo. As rotas `/fiscal-documents/billing/nfce` vêm do código complementar do projeto (módulo Faturamento). Não vale para contas de mesa.
- Sem a opção, o código gerado não muda.

## 8.29.0

### ✨ Novidades

Switch que começa ligado. Mudança aditiva: campo opcional.

- `IFormSwitch.defaultValue` (`boolean`): valor inicial do switch num registro novo (ausente continua `false`). O rapida-code-generator já usava esse campo no form e no default do schema do banco, mas a interface não o declarava; quem precisava contornava com `Object.assign`.
- O default do banco só vale quando o documento é criado ou lido por documento: registro antigo sem o campo aparece ligado na edição, mas não em listagens (`aggregate`) nem em filtros.
- `defaultValue: true` com `recordTimestamp: true` é reprovado: consentimento precisa de ação da pessoa (LGPD) e não pode começar marcado.
- Schema de `defaultValue` em `form-switch.ref.json`.

## 8.28.0

### ✨ Novidades

Tipo de perfil fixado pela origem do usuário. Mudança aditiva: campos opcionais.

- `IProject.flows.profiles.ownerProfile` e `invitedProfile` (`TProfileType`: `"personProfile"` ou `"companyProfile"`): opt-in que fixa o perfil de quem é dono de um workspace (`mainUserEmail` ou cadastro aberto) e de quem entrou por convite para o time de outro workspace. Ausentes, o usuário continua escolhendo entre os perfis declarados.
- O schema reprova o valor que aponta para um perfil não declarado em `flows.profiles`.

## 8.27.0

### ✨ Novidades

Integração com a 99Food e com o iFood, juntas ou separadas. Mudança aditiva: campos opcionais.

- `IModule.salesChannels.food99` (`ISalesChannels`, `IFood99Channel`): liga o canal 99Food no módulo do quadro de pedidos. `autoAccept` aceita sozinho os pedidos que chegam (a 99 cancela o que não for aceito em 5 minutos) e `pollSeconds` é o intervalo da consulta de pedidos (mínimo 5).
- `IBackend.food99` (`IFood99Credentials`): `appId`, `appSecret` e `baseUrl` do integrador na 99. São da empresa que integra, não de cada loja: vão para o `.env` do backend. O token de cada loja nasce no sistema, quando a loja autoriza.
- `TStoreSalesChannel` ganha `"food99"`.
- Campos do pedido de app de entrega em `IStoreOrder`: `externalOrderId` (texto, a 99 usa números de 64 bits), `externalOrderIndex`, `pickupCode` (código que o entregador informa na retirada), `courier` (`TStoreOrderCourier`: `"platform"` ou `"store"`), `externalAcceptedAt`, `externalRequest` (`IStoreOrderExternalRequest`: cancelamento ou reembolso pedido pelo cliente), `externalSyncError` (`IStoreOrderExternalSyncError`), `cashAdvance` (dinheiro adiantado pelo entregador do app) e `cashAdvanceConfirmedAt`.
- Schemas de `salesChannels` em `module.ref.json` e de `food99` em `backend.ref.json`.
- iFood: `IModule.salesChannels.ifood` (`IIfoodChannel`), `IBackend.ifood` (`IIfoodCredentials`, `TIfoodAppType`), `"ifood"` em `TStoreSalesChannel`, os campos `externalDisplayId`, `externalDispute` (`IStoreOrderExternalDispute`, `IStoreOrderDisputeAlternative`), `externalBenefits` (`IStoreOrderExternalBenefit`), `externalCancelRequestedAt`, `externalConfirmBy`, `externalTest`, `customerDocument`, `cardBrand` e `scheduledWindow` (`IStoreOrderScheduledWindow`) em `IStoreOrder`, e os schemas correspondentes.

## 8.26.0

### ✨ Novidades

Ajuda da quantidade nos itens de um array. Mudança aditiva: campo opcional.

- `IFormArray.quantityHint` (`IFormArrayQuantityHint`): em cada item, a unidade da quantidade (vinda do registro escolhido no autocomplete), a conversão para conferir a conta (ex.: 0,15 kg = 150 g) e um aviso quando a quantidade passa do limite da unidade (`warnAbove`). Usado na aba "Insumos" do produto, que deixa de pedir a unidade da receita.
- `quantityHint.unitRecord`: a unidade pode vir de outro registro apontado pelo escolhido (a opção aponta o insumo). `isRequired` torna a quantidade obrigatória quando o item tem unidade, e `withoutUnitLabel` é o texto do item sem esse registro (opção sem insumo). Vale também no array mostrado dentro de outro (`showInside`).
- Schema de `quantityHint` em `form-array.ref.json`.

Alerta de estoque por insumo. Mudança aditiva: widget novo no painel.

- `IDashboardStockAlert` (`componentType: "stockAlert"`): card "Estoque baixo" com os insumos que acabaram ou estão abaixo do mínimo (`minimumStock` do produto), o que cada um afeta e o atalho "Registrar entrada". Requer os forms de produtos, entradas e saídas de estoque. Schema `dashboard-stock-alert.ref.json`.
- O produto com `minimumStock` ganha `stockBalance` e `stockAlert` (`"low"` ou `"out"`), calculados pelo backend, para usar em `IProject.notifications`.

### 💥 Mudança

Quantidade do insumo da opção por produto, baixada na etapa da ficha técnica.

- `IProductOptionLink.supplyQuantity`: quanto do insumo da opção sai a cada escolha neste produto, decimal e na unidade do insumo. Obrigatório quando a opção tem insumo; sem ele, a opção fica indisponível no produto.
- `IStoreOption.supplyQuantity` fica obsoleto e é ignorado (saiu do cadastro da opção).
- `IStoreOrderSelectionLine.supplyProductId` e `supplyQuantity`: o insumo de cada escolha vai com o pedido para o vendedor, que o baixa na mesma etapa da ficha técnica (antes, a loja e o balcão baixavam na venda).

## 8.25.0

### ✨ Novidades

Prévia da loja na configuração. Mudança aditiva: interface e campo opcional.

- `IStorefrontPreview` descreve a loja que lê uma configuração (título, `IProject.store`, cores, logo e APIs de produtos e categorias).
- `IFormTab.tabs[].storefrontPreview`: mostra a prévia da loja ao lado dos campos da aba, atualizada enquanto o form é editado.
- Schema `storefront-preview.ref.json`: o projeto com a prévia mal preenchida passa a ser reprovado na validação.

## 8.24.0

### ✨ Novidades

Primeiros passos no painel. Mudança aditiva.

- `IDashboardOnboarding` (`componentType: "onboarding"`) em `IProject.dashboard`: fases e passos, próximo passo, dependências, "Esconder por agora" e estado de conclusão. Cada passo é concluído por registros existentes, campos preenchidos ou rota visitada.

## 8.23.0

### ✨ Novidades

Sublista agrupada nos formulários. Mudança aditiva: campo opcional.

- `IFormArray.showInside` (`IFormArrayShowInside`): o array aparece dentro de cada item de outro array e continua gravado na raiz do registro. Usado em "Adicionais e opções deste produto", dentro de cada grupo de opções na configuração de venda.
- Schema de `showInside` em `form-array.ref.json`: campos obrigatórios, tipos e chaves desconhecidas são validados na montagem do projeto.

## 8.22.0

### 💥 Mudança

Regras do grupo por produto saem da linha de opção e vão para uma lista de grupos na configuração de venda.

- Novo `IProductOptionGroupLink` (campo `productOptionGroups` da configuração de venda): `storeOptionGroupId`, `isRequired`, `minChoices` e `maxChoices` do grupo naquele produto. Grupo sem linha usa o padrão do grupo; com o grupo repetido, vale a primeira linha.
- `IProductOptionLink` perde `isGroupRequired`, `groupMinChoices` e `groupMaxChoices` (vindos na 8.21.0 e ainda sem uso fora da branch de rapida-projects).

## 8.21.0

### ✨ Novidades

Escolha obrigatória por produto. Mudança aditiva: campos opcionais.

- `IProductOptionLink`: `isGroupRequired`, `groupMinChoices` e `groupMaxChoices`, as regras do grupo da opção naquele produto (o mesmo grupo pode ser obrigatório num produto e não em outro). Entre as opções do mesmo grupo no produto, basta uma marcada para o grupo ser obrigatório, vale o maior mínimo e o menor máximo preenchidos; vazio, vale o padrão do grupo.
- `IStoreOptionGroup.isRequired` fica obsoleto: sai do form do grupo, mas grupos antigos com `true` continuam obrigatórios em todos os produtos.

## 8.20.0

### ✨ Novidades

Mesas e comandas e acerto do entregador (Fase 7 do PDV genérico). Mudança aditiva: interfaces, campos opcionais e regras novas.

- `src/interfaces/service-tab.interface.ts`: `TServiceSpotKind` (mesa ou comanda), `TServiceMode` (só mesas, só comandas ou as duas), `TServiceTabStatus` (aberta, conta pedida, fechada), `IServiceTab` (conta que junta os pedidos até o pagamento, sempre no turno de um caixa aberto) e `IServiceSpot`.
- `ICashSettings`: `serviceMode`, `tables` e `tabs` (numeração).
- `TStoreSalesChannel` ganha `"service"`; `IStoreOrder` ganha `serviceSpot` e `serviceTabId`.
- `src/utils/service-tab.ts`: `serviceLabelsOfRange`, `mergeServiceLabels`, `serviceTabTotalOf` e `serviceTabPaymentOf` (pagamento parcial para dividir a conta; só o dinheiro dá troco).

Acerto do entregador:

- `IStoreSettings.deliveryCardTerminalId`: maquininha que sai com o entregador; o pedido pago no cartão na entrega usa esta, sem perguntar a quem está no quadro.
- `IStoreOrder`: `deliverySettledAt`, `deliverySettledShiftId` e `deliverySettledBy` (quando, em qual turno e por quem o caixa acertou o pedido pago na entrega ou na retirada).
- `src/utils/delivery-settlement.ts`: `deliveryTerminalOf` (informada ou padrão da entrega), `deliverySettlementActionOf` (manter, lançar ou estornar e lançar de novo) e `deliverySettlementSummaryOf` (dinheiro para a gaveta, maquininha, Pix direto e cartões sem maquininha).

## 8.19.0

### ✨ Novidades

Tela de balcão (Fase 6 do PDV genérico). Mudança aditiva: interfaces e campos opcionais.

- `src/interfaces/counter.interface.ts`: `TStoreSalesChannel` ("online" ou "counter"), `TCounterPaymentChoice` (dinheiro, Pix pela chave da loja, Pix na maquininha, crédito e débito), `IStoreOrderPayment` (pagamento da venda dividida), `ICounterDiscount` e `ICashSettings` (limite, aviso de sangria, conferência cega, formas e caixas).
- `IStoreOrder`: `salesChannel`, `payments`, `changeGiven`, `cashShiftId` e `receivableAccountIds`; a venda do balcão entra no quadro em "Recebido", já paga.
- `ICashShift`: `salesByMethod`, `salesCount`, `cancelledCount` e `countedByMethod` (fechamento por forma).
- `IStoreSettings.pixCity`: cidade de quem recebe no QR do Pix do balcão.
- `src/utils/counter.ts`: `counterDiscountOf`, `counterPaymentsOf` (só o dinheiro gera troco), `counterNetByMethod` e `closingDifferencesOf`.

## 8.18.0

### ✨ Novidades

Ficha técnica, custo, baixa dos insumos e CMV (Fase 5 do PDV genérico). Mudança aditiva: interfaces, campos opcionais e regras novas.

- `src/interfaces/recipe.interface.ts`: `TMeasureUnit`, `IRecipeLine` (quantidade decimal e `inputUnit`, a unidade na receita), `IRecipeProduct` (`stockByRecipe`, "baixa pela ficha técnica"), `IStockCostEntry` e `TRecipeStockStage` (etapa da baixa dos insumos, para a 5.2).
- `src/utils/recipe.ts`: `convertQuantity` (kg/g/mg e l/ml; famílias diferentes devolvem null), `weightedAverageCost` (custo médio ponderado das entradas), `recipeCostOf` (custo da ficha, com os insumos sem custo e os de unidade incompatível) e `marginOf` (margem em valor e percentual).
- `IStoreSettings.recipeStockStage` (etapa da baixa dos insumos: `received`, `preparing` ou `delivered`; padrão `preparing`) e `IStoreOrder.recipeStockOutIds` (saídas de estoque dos insumos do pedido); `IStoreOrder.itemCosts` e `costSnapshotAt` (foto do custo na entrega, para o relatório de CMV, 5.3).
- `src/utils/recipe.ts` (5.2): `reachedRecipeStage`, `recipeConsumptionOf` (consumo do pedido por insumo, na unidade do insumo) e `recipeAvailabilityOf` (quantas unidades do produto preparado dá para fazer com o saldo).

## 8.17.0

### ✨ Novidades

Maquininhas e lançamento automático na conta a receber (Fase 3 do PDV genérico). Mudança aditiva: campos novos opcionais.

- `ICardTerminal` (`src/interfaces/card-terminal.interface.ts`): maquininha com adquirente, conta de destino e taxa e prazo (D+N) por modalidade (débito, crédito à vista, Pix na maquininha). Uma loja pode ter várias.
- `IStoreOrderReceivableFields`: campos novos da conta a receber gerada pelo pedido (origem, pedido, forma, maquininha, bruto, taxa, líquido, NSU).
- `IModule.storeReceivables` (`IStoreReceivables`): liga o lançamento automático; `revenueCategoryName` é a categoria das contas geradas (padrão "Vendas da loja").
- `IStoreOrder.cardTerminalId`, `nsu` e `receivableAccountId`; `IStoreSettings.pixBankAccountId` e `cashBankAccountId` (contas onde o Pix direto e o dinheiro entram como recebidos).
- `src/utils/store-receivable.ts`: `needsCardTerminal`, `cardTerminalRateOf` e `storeReceivablePlanOf` (maquininha em aberto em D+N com taxa e líquido; Pix direto e dinheiro liquidados; dinheiro soma no turno aberto).

## 8.16.0

### ✨ Novidades

Caixa e turno (Fase 2 do PDV genérico). Mudança aditiva: campos novos opcionais.

- `ICashShift` (turno de um caixa: fundo, vendas em dinheiro, movimentos, fechamento) e `ICashMovement` (suprimento ou sangria, com quem fez e, quando passa do limite, quem aprovou). `src/interfaces/cash.interface.ts`.
- `cashShift` no módulo (`IModule.cashShift.approvalLimit`): acima deste valor, suprimento e sangria exigem login e senha de quem tem papel 'owner' ou 'manager'. Sem valor, sempre exigem.
- `src/utils/cash.ts`: regras puras de abertura (um turno aberto por caixa), venda em dinheiro, movimento, esperado, diferença e fechamento (diferença exige justificativa; turno fechado não aceita movimento).
- `store-settings.ref.json`: `cashApprovalLimit`.

## 8.15.0

### ✨ Novidades

Pagamentos por pedido (fase 1 do PDV genérico). Mudança aditiva: campos novos opcionais, nada renomeado nem removido.

- `TStorePaymentChoice` (`"debitCard"`, `"creditCard"`, `"pixTerminal"`, `"pixDirect"`, `"cash"`) e `IStoreOrder.paymentChoice`: a forma detalhada escolhida no pedido.
- `TStoreConsumptionMode` (`"dineIn"`, `"takeaway"`) e `IStoreOrder.consumptionMode`: destino do pedido na mesa.
- `IStoreSettings.paymentChoices` (formas ligadas para balcão e mesa) e `IStoreSettings.pixKey` (chave Pix da loja, usada por `"pixDirect"`, sem taxa).
- `IStoreSettings.deliveryPaymentChoices` (formas da entrega: maquininha e dinheiro; sem Pix direto), obrigatória quando o pagamento na entrega está ligado. `storeDeliveryPaymentChoicesOf` em `store-payment.ts`.
- `src/utils/store-payment.ts`: `STORE_PAYMENT_CHOICES`, `STORE_DELIVERY_PAYMENT_CHOICES`, `STORE_CONSUMPTION_MODES`, `storePaymentChoicesOf` (só as formas ligadas; Pix direto só com chave) e `isStorePaymentChoiceAllowed`, que recebe onde o pedido é pago (`TStorePaymentContext`: `"counter"` no balcão e na mesa, `"delivery"` na entrega).
- `store-settings.ref.json`: `paymentChoices`, `deliveryPaymentChoices` e `pixKey`.

## 8.14.0

### ✨ Novidades

Fidelidade ligada ao pedido (Fase 7.3 do plano de segmentos de loja). Lojas sem a funcionalidade continuam como estão; ela não entra no padrão de nenhum segmento.

- `TStoreFeature` ganha `"loyalty"`, com o liga e desliga `loyaltyEnabled`.
- `IStoreLoyaltyTier` e `IStoreLoyaltyBenefit` (`src/interfaces/store-loyalty.interface.ts`): o mesmo cadastro de níveis e vantagens do `loyaltyTier`; na loja, `minVisits` conta os pedidos pagos no período, e a vantagem vira desconto automático em % no fechamento. Fidelidade e cupom não somam: vale o maior. Lidos por `IMarketplace.loyaltyTiersEndpoint` e `loyaltyBenefitsEndpoint`.
- `IStoreOrder.loyaltyTierName` e `loyaltyDiscount`: o vendedor recebe o nível do cliente e o desconto que ele deu.
- `STORE_LOYALTY_TIME_ZONE` em `src/utils/store-loyalty.ts`.
- Validação: `"loyalty"` sem os dois endereços gera aviso na montagem.

## 8.13.0

### ✨ Novidades

Oferta ao adicionar, cross-sell (Fase 7.5 do plano de segmentos de loja). Lojas sem a funcionalidade continuam como estão; ela não entra no padrão de nenhum segmento.

- `TStoreFeature` ganha `"crossSell"`, com o liga e desliga `crossSellEnabled`. Ao adicionar um produto, a loja mostra as ofertas dele; a oferta aceita é outra linha do carrinho, com o preço especial.
- `IProductCrossSellOffer` e `IProductCrossSellLinks` (`src/interfaces/store-cross-sell.interface.ts`): `crossSellOffers` na configuração de venda do produto de origem (produto ofertado e preço especial). O servidor só aplica o preço especial até a quantidade do produto de origem no mesmo pedido; o resto sai pelo preço normal.
- `STORE_CROSS_SELL_OFFERS_LIMIT` (3) em `src/utils/store-cross-sell.ts`.
- Validação: `"crossSell"` sem `productSellingSettingsEndpoint` gera aviso na montagem.

## 8.12.0

### ✨ Novidades

Várias coleções na home (Fase 7.2 do plano de segmentos de loja). Lojas sem a funcionalidade continuam como estão; ela não entra no padrão de nenhum segmento.

- `TStoreFeature` ganha `"collections"`, com o liga e desliga `collectionsEnabled`. Os "Destaques" (`featuredProductIds`) continuam como estão.
- `IStoreCollection` (`src/interfaces/store-collection.interface.ts`): título, subtítulo, produtos na ordem, ordem entre coleções e ativa. É um cadastro próprio, lido pela loja por `IMarketplace.collectionsEndpoint`, porque os forms não guardam lista dentro de lista.
- `STORE_HOME_COLLECTIONS_LIMIT` (6) e `STORE_COLLECTION_PRODUCTS_LIMIT` (8) em `src/utils/store-collection.ts`.
- Validação: `"collections"` sem `collectionsEndpoint` gera aviso na montagem.

## 8.11.0

### ✨ Novidades

Vitrine de cupons (Fase 7.1 do plano de segmentos de loja). Lojas sem a funcionalidade continuam como estão; ela não entra no padrão de nenhum segmento.

- `TStoreFeature` ganha `"couponShowcase"`, com o liga e desliga `couponShowcaseEnabled`. Só funciona junto com `"coupons"` e `IMarketplace.couponsEndpoint`: a loja publica a página `/cupons` e um aviso na home com os cupons marcados para a vitrine.
- `IStoreCoupon.isPublic`: o cupom aparece na vitrine (ativo, dentro do prazo e com uso disponível). Sem o campo, continua só para quem conhece o código.
- `STORE_COUPON_SHOWCASE_LIMIT` (20) em `src/utils/store-coupon.ts`.
- Validação: `"couponShowcase"` sem `"coupons"` ou sem `couponsEndpoint` gera aviso na montagem (`checkStoreReferences`).

## 8.10.0

### ✨ Novidades

Selos no produto (Fase 7.4 do plano de segmentos de loja). Lojas sem a funcionalidade continuam como estão; ela não entra no padrão de nenhum segmento.

- `TStoreFeature` ganha `"productBadges"`, com o liga e desliga `productBadgesEnabled`. Só é gerada quando o projeto lista em `store.features`.
- `IStoreBadge` e `TStoreBadgeTone` (`src/interfaces/store-badge.interface.ts`): selo com nome, ícone Lucide opcional, tom (`neutral`, `success`, `warning`, `danger` ou `brand`, a cor da loja), ativo e ordem. O cadastro é reaproveitável e lido pela loja por `IMarketplace.badgesEndpoint`; cada produto aponta os selos em `badgeIds` da configuração de venda (`IProductBadgeLinks`), e a variação sem configuração própria mostra os do principal.
- `STORE_BADGE_TONES` e `STORE_BADGES_PER_CARD` (2 no cartão; a página do produto mostra todos) em `src/utils/store-badge.ts`.
- Validação: `store.features` com `"productBadges"` sem `backend.marketplace.badgesEndpoint` e `productSellingSettingsEndpoint` num mesmo ambiente gera um aviso na montagem (`checkStoreReferences`).

## 8.9.0

### ✨ Novidades

Dados do quadro de pedidos do vendedor (Fase 8.1 do plano de segmentos de loja).

- `TStoreOptionGroupKind` e `IStoreOptionGroup.kind` (`src/interfaces/store-option.interface.ts`): o grupo de opções diz se é opção comum (`"option"`, o padrão), retirar ingrediente (`"remove"`, "SEM cebola"), modo de preparo (`"preparation"`, ponto da carne) ou adicional (`"addon"`, "+ bacon"). `STORE_OPTION_GROUP_KINDS` lista os tipos. A escolha do pedido leva o tipo em `IStoreOrderItemSelection.kind`.
- `IStoreOrder.customerPhone` (WhatsApp do cliente, só dígitos), pedido no checkout junto com o nome.
- `TStoreOnlinePaymentType` e `IStoreOrder.onlinePaymentType`: o meio do pagamento online (Pix, cartão…), a partir do `payment_type_id` do Mercado Pago (`storeOnlinePaymentTypeOf` e `STORE_MERCADO_PAGO_PAYMENT_TYPES` em `src/utils/store-order.ts`).
- `IStoreOrderSelectionLine` e `IStoreOrder.itemSelections`: as escolhas de todas as linhas numa lista só do pedido, com `itemIndex`, porque os forms do vendedor não guardam lista dentro de lista.
- `IStoreOrder.seenAt`: quando o vendedor abriu ou mexeu no pedido pela primeira vez (sem ele, o quadro mostra "NOVO").
- `IModule.storeOrdersBoard` (`IStoreOrdersBoard`, com o segmento da loja) e `module.ref.json` (Fase 8.2): no módulo de pedidos da loja, o gerador cria o quadro de pedidos do vendedor. `STORE_ORDER_FULFILLMENT_STATUSES` lista as etapas na ordem do quadro.
- `IStoreSettings.payOnDeliveryOnly`: loja só com pagamento na entrega ou na retirada (maquininha ou dinheiro). Com o pagamento na entrega ligado, o checkout deixa de oferecer o online e a loja recusa pedido online (`ONLINE_PAYMENT_UNAVAILABLE`).

## 8.8.0

### ✨ Novidades

Sessões e setores (Fase 5.1 do plano de segmentos de loja).

- `IProductSessionFields` (`src/interfaces/store-variant.interface.ts`): o evento ou passeio lista as sessões (`IProductSession`: data, hora "HH:MM" e local) e os setores (`IProductSector`: nome, capacidade e preço opcional). O Backoffice gera um produto filho por sessão × setor, como as variações, com estoque igual à capacidade; o filho guarda `sessionStartsAt` (a loja esconde a sessão que já começou) e `sessionCapacity`.
- services e events passam a ter `"productVariants"` e `"productOptions"` no padrão, para a escolha de sessão e setor e o preço por tipo (inteira/meia).
- Titulares e participantes (Fase 5.3): `TStoreFeature` ganha `"attendees"` (padrão em events e services), com o liga e desliga `attendeesEnabled`. No checkout, a etapa de entrega dá lugar à de titulares (events: nome e CPF de cada ingresso) ou participantes (services: nome; CPF na meia-entrada). `IStoreOrderAttendee` e `IStoreOrderItem.attendeesSummary` (os titulares em texto para o vendedor).
- Ingresso e voucher com QR (Fase 5.4): `TStoreFeature` ganha `"tickets"` (padrão em events e services), com o liga e desliga `ticketsEnabled`. Pago o pedido, a loja emite um `IStoreTicket` por titular (ou por unidade), com um código assinado que vai no QR, no e-mail e em "Minha conta"; a meia sai marcada.
- Conferência na entrada (Fase 5.5): `IStoreOrder.tickets` (os ingressos chegam ao vendedor com o pedido) e `IStoreTicket.usedBy`. `IFormInput.scanQrCode` põe o botão "Ler QR" no campo (câmera do celular; onde o navegador não lê, digita-se o código).
- Cancelamento de ingresso e passeio (Fase 5.6): `TStoreReturnType` ganha `"cancellation"` e `TStoreReturnReason` ganha `"cantAttend"` e `"scheduleChange"`. Em events e services (que passam a ter `"returns"` no padrão), o pedido de devolução vira cancelamento: com o pedido pago, sem ingresso usado e até `IStoreSettings.cancellationDeadlineHours` antes da sessão (padrão `STORE_CANCELLATION_DEADLINE_HOURS`, 48). Aprovado, o estorno no Mercado Pago anula os ingressos.
- Cota de meia-entrada: `IProductSessionFields.halfPriceQuotaPercent` (% da capacidade de cada sessão × setor; vazio, sem cota) e `IStoreOption.isHalfPrice` (a opção que conta na cota). A loja recusa a meia quando a cota acaba; a inteira continua à venda.

## 8.7.0

### ✨ Novidades

Reserva de estoque (Fase 4 do plano de segmentos de loja). Lojas sem a funcionalidade continuam como estão.

- `TStoreFeature` ganha `"stockReservation"` (ligada por padrão em services e events), com o liga e desliga `stockReservationEnabled` e `IStoreSettings.reservationMinutes` (de 5 a 60). O pedido aguardando pagamento segura o estoque por esse prazo; vencido, o pedido é cancelado, o link de pagamento expira e a quantidade volta.
- `STORE_SEGMENT_RESERVATION_MINUTES` (retail 30, food 15, services 15, events 10) e `STORE_RESERVATION_MINUTES_RANGE` em `src/utils/store-segment.ts`.
- Em services e events, o checkout não oferece boleto nem pagamento em lotérica (`ticket` e `atm`): eles levam dias para compensar e não cabem numa reserva de minutos.
- `IStoreOrder.overCapacity`: o pagamento chegou depois que a reserva venceu e não há mais estoque, ou foi pago acima do estoque. O pedido chega ao vendedor "em análise" para ele manter, trocar ou estornar; o estorno feito no Mercado Pago cancela o pedido na loja.

## 8.6.0

### ✨ Novidades

Variação como produto filho (Fase 3.3 do plano de segmentos de loja). Lojas sem a funcionalidade, ou sem produtos com filhos, continuam como estão.

- `TStoreFeature` ganha `"productVariants"` (ligada por padrão em retail), com o liga e desliga `productVariantsEnabled`.
- `IProductVariantFields` (`src/interfaces/store-variant.interface.ts`): o pai lista os atributos em `variantOptions` (`IProductVariantOption`: nome e valores separados por vírgula, ex.: Tamanho "P, M, G"); cada filho tem `parentProductId`, `variantAttributes` (`IProductVariantAttribute`) e `isVariantActive`. O filho é um produto com estoque próprio; sem configuração de venda própria, usa o preço, os descontos e os adicionais do pai.
- `IMarketplaceProductFieldMap` ganha `parent`, `variantAttributes` e `variantActive`, para lojas cujo vendedor usa outros nomes.

## 8.5.0

### ✨ Novidades

Adicionais e opções do produto (Fase 3.1 do plano de segmentos de loja). Lojas sem a funcionalidade continuam como estão.

- `TStoreFeature` ganha `"productOptions"` (ligada por padrão em food), com o liga e desliga `productOptionsEnabled`.
- `IStoreOptionGroup` (nome, obrigatório, mínimo e máximo de unidades) e `IStoreOption` (grupo, nome, preço padrão, máximo por opção, disponível, insumo e quantidade do insumo), lidos pela loja por `IMarketplace.optionGroupsEndpoint` e `IMarketplace.optionsEndpoint`. O cadastro é reaproveitável: cada produto lista as opções que oferece em `IProductOptionLink` (opção e preço, vazio usa o padrão).
- `IStoreOrderItemSelection` ganha `optionId` e `quantity` (a mesma opção pode entrar mais de uma vez, até `maxQuantity`). `IStoreOrderItem` ganha `selectionsSummary`, as escolhas em texto para o vendedor.
- `STORE_OPTION_MAX_QUANTITY` (10) em `src/utils/store-order.ts`.
- Preço por tipo (Fase 3.2): `IStoreOption.priceType` (`TStoreOptionPriceType`: `"add"`, acréscimo em reais, o padrão; ou `"percentOff"`, desconto em % do preço do produto). Um grupo obrigatório de escolha única com "Inteira" (0%) e "Meia" (50%), ou "Adulto" e "Criança", serve para qualquer produto, qualquer que seja o preço. `IStoreOrderItemSelection.priceDelta` passa a aceitar valor negativo (desconto). A cota de meia-entrada por sessão fica para a fase de sessões.

## 8.4.0

### ✨ Novidades

Linha do pedido com escolhas e observação (Fase 2 do plano de segmentos de loja). Pedidos sem escolhas nem observação continuam como estão.

- `IStoreOrderItem` ganha `selections` (`IStoreOrderItemSelection`: grupo, opção e acréscimo de preço) e `note` (observação do cliente). Duas linhas do mesmo produto com escolhas ou observação diferentes são linhas separadas. As opções e os acréscimos são preenchidos pelas fases seguintes; esta versão só define onde a linha os guarda.
- `TStoreFeature` ganha `"itemNotes"` (observação por item, ligada por padrão em food), com o liga e desliga `itemNotesEnabled`. `STORE_ITEM_NOTE_MAX_LENGTH` (140) em `src/utils/store-order.ts`.

## 8.3.0

### ✨ Novidades

Segmento da loja. Projetos sem o campo continuam como estão.

- `IProjectStore.segment` (`TStoreSegment`: `"retail"`, `"food"`, `"services"` ou `"events"`): um segmento por loja. Ele escolhe os padrões do segmento (textos, funcionalidades ligadas, rótulos do andamento do pedido, etapas do checkout); cada funcionalidade continua podendo ser ligada ou desligada em `features`. Sem ele, a loja se comporta como `"retail"`.
- Sem `features`, vale o padrão do segmento (`STORE_SEGMENT_DEFAULT_FEATURES` em `src/utils/store-segment.ts`); com a lista, ela sempre vale, mesmo vazia. `storeFeaturesOf(store)` devolve a lista que vale, para o gerador e para o `getStoreSettingsModule`. Padrões: retail com tudo menos o blog; food com `whatsappButton`, `favorites`, `coupons` e `reviews`; services com `whatsappButton`, `stockAvailability`, `installments`, `coupons` e `reviews`; events com `stockAvailability`, `installments` e `coupons`.
- Catálogo: `IStoreSettings.catalogLayout` (`TStoreCatalogLayout`: grade ou lista), `catalogColumns` (2, 3 ou 4 colunas da grade no computador) e `productImageAspect` (`TStoreImageAspect`: `"auto"`, a foto inteira como sempre, ou recortada em `"square"`, `"landscape"` e `"portrait"`). Sem eles, vale o padrão do segmento (`STORE_SEGMENT_DEFAULT_SETTINGS`): food em lista com foto quadrada, services e events com foto deitada, retail como sempre.
- Horário de funcionamento: `TStoreFeature` ganha `"openingHours"` (ligada por padrão em food) e `IStoreSettings` ganha `openingHours` (`IStoreOpeningHours`: `TStoreWeekday`, `opensAt` e `closesAt` em `"HH:MM"`; fechar antes de abrir atravessa a meia-noite), `timeZone` (fuso IANA, padrão `"America/Sao_Paulo"`), `ordersPaused` e o liga e desliga `openingHoursEnabled`. Fora dos períodos, ou com a loja pausada, a loja não aceita pedidos.
- Retirada na loja: `TStoreFeature` ganha `"pickup"` (ligada por padrão em food), com o liga e desliga `pickupEnabled` e `IStoreSettings.pickupAddress` (vazio usa `address`). `IStoreOrder.deliveryMethod` (`TStoreDeliveryMethod`: `"delivery"` ou `"pickup"`, padrão `"delivery"`): na retirada o pedido não tem endereço nem frete, e `"shipped"` quer dizer pronto para retirar.
- Entrega por bairro: `TStoreFeature` ganha `"districtDelivery"` (ligada por padrão em food), com o liga e desliga `districtDeliveryEnabled` e `IStoreSettings.deliveryDistricts` (`IStoreDeliveryDistrict`: nome, taxa e prazo em texto). O cliente escolhe o bairro numa lista; bairro fora dela não é atendido. Com ela ligada, o frete por faixa de CEP não é usado.
- Pedido mínimo: `IStoreSettings.minimumOrderValue` (subtotal dos itens); 0 ou vazio não exige mínimo.
- Pagar na entrega: `TStoreFeature` ganha `"payOnDelivery"` (ligada por padrão em food), com o liga e desliga `payOnDeliveryEnabled`. `IStoreOrder` ganha `paymentMethod` (`TStorePaymentMethod`: `"online"` ou `"onDelivery"`), `changeFor` (troco para) e `paymentReceived` (o vendedor marca quando recebe). O pedido na entrega não passa pelo Mercado Pago, chega confirmado ao vendedor e baixa o estoque na confirmação.
- Aviso da validação: `store.segment` fora de skeleton `"ecommerce"`/`"marketplace"` é ignorado.

## 8.2.1

### 🐛 Correções

Só avisos da validação; nenhum contrato muda.

- `recordTimestamp` num segundo form do módulo não dá mais aviso: cada form gera a própria entidade e grava o consentimento. O aviso da 8.1.1 estava errado. Agora só avisa quando o form repete a entidade (`contracts[0].id`) de um form anterior, caso em que o gerador não cria o backend dele.
- `kpis.sumOf` e `kpis.filter` são conferidos contra o form da entidade da lista (o que tem o mesmo endpoint do `dataSource`), não contra todos os forms do módulo. Sem form com esse endpoint, continuam conferidos contra os forms do módulo.
- `kpis.sumOf` precisa ser um `input` numérico, como exige a rota de soma do backend gerado. Um select com `dataType` numérico passa a avisar.
- `columnGroup` interrompido por uma coluna sem grupo passa a avisar.
- Testes para `checkListReferences` (`list-references.test.ts`).

## 8.2.0

### ✨ Novidades

Campos opcionais em `IAgentContractBinding.intentMapping.formFields[]` para o agente de IA consultar dados de clientes sem expor registros de terceiros. Bindings sem eles continuam como estão.

- `isRequired` (`boolean`): o parâmetro entra em `required` no schema da tool em qualquer action, inclusive `"get"`, e a tool gerada recusa a chamada sem ele antes de chamar a API.
- `matchMode` (`"exact" | "partial"`, só em `"get"`): `"exact"` compara o texto inteiro (sem diferenciar maiúsculas) em vez de buscar por trecho. Padrão `"partial"`.

## 8.1.1

### 🐛 Correções

Só avisos da validação; nenhum contrato muda.

- `recordTimestamp` dentro de um array ou fora do primeiro form do módulo agora dá aviso: o backend gerado só grava o consentimento no nível de cima do primeiro form, então nesses lugares o aceite não era registrado. Os forms de perfil (`flows.profiles`) também são conferidos.
- A colisão dos campos do consentimento compara o nome como o gerador grava no backend: `accepted-terms` gera `accepted_termsAt`.
- Primeiros testes do pacote (`bun test`), para `checkFormReferences`.

## 8.1.0

### ✨ Novidades

Campos opcionais para escolher como as opções de checkbox e radio aparecem. Forms sem eles continuam como estão.

- `display` (`TChoiceDisplay`, em `choice-display.interface.ts`) em `IFormCheckbox` e `IFormRadio`: `"list"` (padrão, uma opção por linha), `"chips"` (botões lado a lado, para opções curtas como dias da semana) ou `"cards"` (cartões com texto de apoio, para escolhas que mudam o resto do formulário).
- `description` (`TTranslatable`) em `ICheckboxOption` e `IRadioOption`: texto de apoio da opção, mostrado com `display: "cards"`.
- `itemLabel` (`TTranslatable`) em `IFormArray`: nome de um item no singular ("dependente"), usado em "Adicionar dependente", no título de cada item e no remover. Sem ele, a tela usa "item".
- `recordTimestamp` (`boolean`) em `IFormSwitch`: consentimento. Guarda o último aceite e a última revogação, não um histórico completo. Ao ligar, o backend gerado grava a data e o usuário em `<name>At` e `<name>By`; ao desligar, grava a revogação em `<name>RevokedAt` e `<name>RevokedBy`, sem apagar o aceite. Ligar de novo troca o aceite e limpa a revogação. O formulário mostra "Registrado em ..." ou "Revogado em ..." abaixo do switch.
- `kpis` (`IListKpi[]`, até 4) em `IList`: números-resumo acima da tabela. Cada um conta os registros que cumprem todas as condições de `filter` (`IListKpiCondition[]`: `field`, `op` entre `eq`, `ne`, `lt`, `lte`, `gt`, `gte` e `in`, e `value`, com `"$today"` e `"$tomorrow"` para as datas do dia) ou, com `sumOf`, soma esse campo numérico. `tone` (`TTone` ou `"brand"`, no máximo um `brand`) colore o valor. Clicar aplica as condições na lista.
- `views` (`TListView[]`: `"table"` e/ou `"list"`) em `IList`: modos de ver a lista, o primeiro é o padrão. Com os dois, aparece o seletor Tabela/Lista acima dos dados e a escolha fica salva por pessoa e por tela. O modo Lista mostra um card largo por registro, com avatar, título, subtítulo, situação e até 4 campos.
- Tabela larga em `IList`: `columnViews` (`IListColumnView[]`, cada uma com `label` e as `columns` visíveis) liga o seletor de colunas com as visualizações salvas; `columnGroup` (`TTranslatable`) em cada `listItems` agrupa as colunas no cabeçalho e no seletor; `stickyStart` (`boolean`) deixa a identificação fixa à esquerda e as ações à direita enquanto o meio rola.
- `range` (`boolean`) em `IFormDatePicker`, só em `listFilters`: o filtro vira um período com "De" e "Até" e atalhos (hoje, esta semana, este mês, mês passado), e a lista mostra os registros com a data dentro dele. Em formulários é ignorado.
- Avisos novos na validação (`checkListReferences` e `checkFormReferences`): nomes de `columnViews`, `kpis.sumOf` e `kpis.filter` que não existem; `sumOf` não numérico; mais de um KPI `brand`; `columnGroup` separado; `range` fora de `listFilters`; `recordTimestamp` que gera um campo já existente. Os campos de dentro de arrays também são conferidos. No schema, `op: "in"` exige `value` em lista, e os outros operadores não aceitam lista.

### 📝 Documentação

- `IFormFile.maxSize` é o tamanho máximo de cada arquivo, em bytes (5 MB = 5242880). O front-end gerado mostra o limite na área de envio e recusa arquivos maiores.

## 8.0.0

### 💥 Breaking

Os módulos prontos da loja saem do pacote. O `rapida-partner` volta a guardar só contratos (interfaces, enums, schemas e o `index.ts`); instâncias da DSL ficam no `rapida-projects`.

- Removido `src/modules/` (`getStoreSettingsModule`, `getStoreOrdersModule`, `getStoreCouponsModule`, `getStoreReviewsModule`, `getStoreReturnsModule`, `getStoreBlogModule`). Eles estão agora em `rapida-projects/src/modules/store/`, com o mesmo conteúdo.
- Migração: troque `rapida-partner/src/modules/<módulo>/...` por `src/modules/store/<módulo>/...` do `rapida-projects`. O `rapidaObject.json` gerado não muda.
- Interfaces, schemas e `IMarketplace` não mudam; só os comentários passam a apontar para o `rapida-projects`.

## 7.3.0

### ✨ Novidades

Campos opcionais em `IList` para a tabela padrão das listas. Listas sem eles continuam como estão.

- `description` (`TTranslatable`): frase abaixo do título, dizendo para que a lista serve.
- `tabs` (`IListTabs`): abas com contador acima da tabela, uma por valor de `property` mais "Todos". `options` (`IListTabOption[]`: `label` e `value` como no `ISelectOption`, mais `tone`) é opcional: sem ela, valem as opções do select de mesmo nome no form do módulo, com a cor de cada valor em `tones`. `showCounts` (padrão `true`) liga os contadores.
- `quickFilters` (`string[]`, até 2): `name` dos `listFilters` que ficam ao lado da busca; os demais vão para a área "Mais filtros", que abre abaixo da busca. Sem o campo, a barra mostra só a busca e o botão "Filtros", e todos os filtros ficam na área.
- Em `listItems`:
  - `tones` (`Record<string, TTone>`): tom de cada valor de uma coluna `badge` (`neutral`, `success`, `warning`, `danger`). Em outros tipos de coluna é ignorado.
  - `mobilePriority` (`1 | 2 | 3`): 1 e 2 aparecem no card do celular; 3 só no desktop.
  - `relativeDate` (`"plain" | "deadline"`): texto relativo abaixo da data ("há 3 dias", "em 4 dias"); `deadline` pinta o passado de vermelho e os próximos 7 dias de âmbar.

- `TTone` (`tone.interface.ts`, schema `tone.ref.json`): tom de cor único, usado pelas listas e pelo `IDataStat`. `TDataStatTone` continua existindo como apelido de `TTone`.
- `bun index.ts` avisa quando `quickFilters` cita um nome fora de `listFilters` ou quando `tabs.property` não existe em nenhum form do módulo (sem `tabs.options`).

Requer o `rapida-code-generator` com a tabela padrão (rapida-code-generator#100).


## 7.2.0

### ✨ Novidades

- `IDataStat` (`componentType: "dataStat"`): indicador numérico (KPI) para `IProject.dashboard`. Um único valor calculado sobre os registros de um endpoint, como um `IDataChart` sem agrupamento: `value.aggregator` (`sum`, `avg`, `min`, `max`, `count`, o mesmo `IChartAggregator`), `value.property` e `value.dataType` (`EDataType`, que define a formatação: moeda, data, número). `filters` (`{ key, comparisonOperator, value }`, como `IConditionElement`) aceita os operadores de `IConditionElement` e datas relativas (`"$today"`, `"$startOfMonth"`, `"$startOfNextMonth"`…). `tone` define a cor do card conforme o valor (`neutral`, `success`, `warning`, `danger`), com regras no formato dos filtros sem o `key` (ex.: `> 0` → `danger`). `link` torna o card clicável; `action` (`{ label, route }`, `IDashboardLinkAction`) põe uma chamada de ação no rodapé (ex.: "Resolver agora"). `space` define a largura na grade do painel.
- `IProject.menu.quickCreate` (`IQuickCreateItem[]`): atalhos de criação declarados uma vez (`formId`, `label`, `icon`). Viram o botão "Criar novo" no cabeçalho do painel e alimentam o card `quickCreate`; cada atalho só aparece para quem pode criar no módulo.
- `IDataChart`: `chartType: "progressList"` (barras horizontais em HTML com o número ao lado, na ordem das opções do select agrupado), `data.labels.colors` (cor por valor: `neutral`, `primary`, `success`, `warning`, `danger`), `subtitle` (aceita `{{total}}`) e `action` (link no canto do card).
- `emptyState` (`IDashboardEmptyState`) em `IDataChart` e `IDataStat`: ícone, título, explicação e ações (`primary`/`secondary`) no lugar da mensagem padrão quando não há dados.
- `IProject.dashboard` passa a ser `TDashboardItem[]` (`IComponent | IDashboardBudgetMonitor | IDashboardQuickCreate`, schema `dashboard-item-one-of.ref.json`). Widgets que só existem no painel, fora de `IComponent` e dos módulos: `budgetMonitor` (card de consumo de serviços; requer `deepseekIntegration` ou `mongodbIntegration` com `service: "cost"`) e `quickCreate` (card de atalhos de criação).

Aditiva: projetos sem `dataStat` não mudam. Requer o `rapida-code-generator` com suporte a `dataStat` no painel.


## 7.1.0

### ✨ Novidades

- `IBackend.aiAgentWhatsapp`: credenciais do WhatsApp que o agente de IA usa, separadas de `IBackend.whatsapp`. `whatsapp` continua ligando os fluxos de WhatsApp do backend (webhooks, envio, grupos) e o monitoramento de custo; `aiAgentWhatsapp` não gera os fluxos, só o monitoramento. Sem o campo novo, o agente ainda lê `whatsapp` (o gerador avisa).

Aditiva: os projetos com agente migram quando quiserem parar de gerar fluxos de WhatsApp que não usam.

### 📝 Documentação

- Comentários de `IAiAgentConfig` e as descrições do schema do agente em pt-BR, como o resto da DSL.


## 7.0.0

### 💥 Mudanças que quebram

- `businessContext.targetBackendProjectId` (nunca lido) e `businessContext.targetBackendDefinitionFile` saem. No lugar, `businessContext.targetBackend: { definitionFile, baseUrl }` torna o backend em outro projeto Rapida de primeira classe: o agente resolve contratos, endpoints das tools fixas e histórico só no projeto alvo e chama a URL dele (`BOT_API_BASE_URL`). O usuário do bot precisa existir no backend alvo. Migração mecânica: remover `targetBackendProjectId` dos projetos (nenhum usava `targetBackendDefinitionFile`).


## 6.1.1

### 📝 Documentação

- `aiAgentConfig` passa a ser descrito como capacidade do projeto: o gerador cria o agente sempre que ele existe, em qualquer skeleton. `skeleton: "aiAgent"` fica documentado como sinônimo de `"backoffice"`. Requer o `rapida-code-generator` com a decisão D2 aplicada.

## 6.1.0

Segunda rodada de contratos do Grupo B da evolução do skeleton ecommerce/marketplace (itens L17, L20, L25, L26, L27 e L28). Todas as mudanças são aditivas: nenhum projeto existente precisa mudar. O comportamento novo na loja depende de suporte no `rapida-code-generator`; no Backoffice do vendedor, os módulos prontos já geram telas e rotas comuns.

### ✨ Novidades

- **Cupom** (L17): `TStoreFeature` ganha `"coupons"`. Módulo pronto `getStoreCouponsModule` (`src/modules/store-coupons`), com lista e formulário "Cupons" e o contrato público `storeCouponsFromStore` (get, `trustedCallers` por padrão; um código por workspace). Tipo `IStoreCoupon` (`TStoreCouponDiscountType`: percentual ou valor fixo; pedido mínimo, validade e limites de uso total e por cliente). A loja aponta para ele em `IMarketplace.couponsEndpoint`; o uso é contado pelos pedidos da loja.
- **Páginas institucionais e legais** (L20): `IStoreSettings` ganha `aboutText`, `privacyPolicyText`, `termsText`, `returnsPolicyText` (texto rico) e `cookieNoticeText`. O módulo `getStoreSettingsModule` ganha a aba "Páginas". Cada página só é publicada quando tem texto.
- **Banners e destaques** (L25): `IStoreSettings` ganha `banners` (`IStoreBanner`: imagem, título, subtítulo, link e texto do botão), `benefits` (`IStoreBenefit`: ícone Lucide, título e texto) e `featuredProductIds`. O módulo de configuração ganha a aba "Vitrine"; a nova opção `featuredProductsApi` diz de onde vêm os produtos (padrão `/products`).
- **Avaliações** (L26): `TStoreFeature` ganha `"reviews"`. Módulo pronto `getStoreReviewsModule`, com moderação (`TStoreReviewStatus`) e resposta do vendedor, contrato público `storeReviewsFromStore` (create, get; uma avaliação por produto e pedido) e a agregação `rating` (soma das notas e contagem, para a média). Tipo `IStoreReview`. A loja aponta para ele em `IMarketplace.reviewsEndpoint`.
- **Devolução e troca** (L27): `TStoreFeature` ganha `"returns"` e `IStoreSettings.returnWindowDays` (prazo para pedir, em dias após a entrega). Módulo pronto `getStoreReturnsModule`, contrato público `storeReturnsFromStore` (create, get). Tipo `IStoreReturnRequest` (`TStoreReturnType`, `TStoreReturnReason`, `TStoreReturnStatus`, `IStoreReturnItem`). A loja aponta para ele em `IMarketplace.returnsEndpoint`; o reembolso continua sendo da loja.
- **Blog** (L28): módulo pronto `getStoreBlogModule` para a funcionalidade `"blog"`, que já existia, com artigos (título, nome na URL, resumo, capa, conteúdo em texto rico, data de publicação) e o contrato público `storeBlogPostsFromStore` (get, getById). Tipo `IStoreBlogPost`. A loja aponta para ele em `IMarketplace.blogPostsEndpoint`.
- `IContractAggregation.count`: inclui em cada grupo o número de registros em `count`.

## 6.0.0

### 💥 Mudanças que quebram

- `aiAgentConfig.infrastructure.messengers` deixa de aceitar `"instagram"`: o adaptador gerado era um stub que descartava as mensagens. O schema passa a exigir ao menos um mensageiro, sem repetição. Migração mecânica: tirar `"instagram"` da lista (só o `katia` declarava).

### ✨ Novidades

- `IBackend.telegram.telegramBotToken`: token do bot do Telegram, por ambiente, para o agente com o mensageiro `"telegram"`. Antes não havia campo e o `TELEGRAM_BOT_TOKEN` saía sempre vazio. Telegram segue sem validação em conversa real.


## 5.0.0

### 💥 Mudanças que quebram

- `aiAgentConfig.businessContext.botCredentials` passa a ser obrigatório, com e-mail (mínimo 3 caracteres) e senha (mínimo 8). O backend Nest gerado cria esse usuário de serviço ao subir, de forma idempotente e com a senha do `.env`, no workspace do dono (`flows.invitation.mainUserEmail`), com o papel `"aiAgent"` limitado às entidades que as tools do agente usam. Migração manual: cada projeto precisa de segredo próprio no Infisical do tenant.


## 4.1.0

### ✨ Novidades

- `IAiAgentConfig.capabilities` (`identity`, `scheduling`, `knowledgeBase`, `media`, todos `true` por padrão): liga ou desliga cada grupo de tools fixas. Grupo desligado não é gerado, não aparece no prompt padrão nem na conferência de endpoints; o lembrete só existe com `scheduling`.
- `IAgentContractBinding.description`: texto que o LLM lê para decidir quando chamar a tool, com precedência sobre o `userStory` do contrato.
- `IAgentContractBinding.idPrompt`: de onde o LLM tira o id nas ações `getById`/`update`/`softDelete`/`hardDelete`.
- Placeholder `{{TOOLS_TABLE}}` no `systemPromptTemplate`, trocado na geração pela tabela das tools geradas. Os placeholders existentes (`{{ASSISTANT_NAME}}`, `{{CURRENT_DATE}}`, `{{USER_NAME}}`) passam a estar documentados.

### 🔧 Ajustes

- `humanHandoff.contacts[].whatsappPhoneNumber` exige formato E.164 (`+` e de 8 a 15 dígitos).
- `agentIdentity.knowledgeBaseFile` fica opcional (padrão `data/knowledge.md`).
- `businessContext.targetBackendProjectId` fica opcional e documentado como não usado.
- Comentário da lista de tools fixas completo (`mostrar_imagem`, `escalar_para_humano`); nome repetido passa a falhar na geração.

Aditiva, exceto o E.164: `ficharapidaComercial` precisa trocar o telefone provisório.


## 4.0.0

### 💥 Mudanças que quebram

- `IAiAgentConfig.jobs.reminder.cronInterval` e `.timezone` saem. A frequência e o fuso do lembrete passam a ficar em `IBackend.scheduledJobs`, com o id novo `"aiAgentAppointmentReminder"` (por ambiente, como os demais jobs). O `timezone` também é o fuso em que os horários dos agendamentos estão gravados. Migração mecânica: mover os dois valores para uma entrada `{ id: "aiAgentAppointmentReminder", cron, timezone }` em cada `backend[]` do projeto.

### ✨ Novidades

- `jobs.reminder.recipients` (`TAppointmentReminderRecipient[]`): quem recebe o lembrete, `"client"` (quem agendou) e/ou `"professional"` (o profissional do agendamento). Padrão: os dois.
- `jobs.reminder.whatsappTemplates` (`IWhatsappMessageTemplate`): modelo aprovado na Meta por destinatário, com a ordem dos parâmetros documentada. Fora da janela de 24 h a Meta só entrega modelo aprovado.

Requer o `rapida-code-generator` com o lembrete lendo `scheduledJobs`.


## 3.7.0

### ✨ Novidades

- `IProject.geminiIntegration` (`service: "chat"`): chave do Gemini para o agente de IA com `aiProvider: "gemini"`. Antes não havia campo e o `GEMINI_API_KEY` do `.env` gerado saía sempre vazio.

### 📝 Documentação

- `IAiAgentConfig`: o agente exige um módulo que exponha `/whatsapp-chat-histories` (histórico de conversa); de onde vem a chave do provedor; modelos conhecidos por provedor; áudio sem chave de transcrição fica desligado.

Aditiva: nenhum projeto precisa migrar.


## 3.6.1

### 🐛 Correções

- `getStoreOrdersModule`: a unicidade de `storeOrderId` por workspace passa do contrato público para o contrato interno do form, que é de onde o gerador cria o índice único. Na 3.6.0 o índice não era criado, e a loja podia gravar o mesmo pedido duas vezes.

## 3.6.0

Contratos do Grupo B da evolução do skeleton ecommerce/marketplace (itens L07, L08, L13 e L15). Todas as mudanças são aditivas: nenhum projeto existente precisa mudar. O comportamento novo depende de suporte no `rapida-code-generator`.

### ✨ Novidades

- **Agregação em contrato público** (`IPublicContract.aggregations`, nova interface `IContractAggregation`): somas agrupadas por um campo (`groupBy` + `sum`), calculadas no banco e expostas com o mesmo `access` do contrato em `GET <endpoint>/aggregations/<id>`. A resposta é `{ _id, <campo>: <total> }[]`.
- **Saldo de estoque somado no vendedor** (L13): `IMarketplace.stockInAggregateEndpoint` e `stockOutAggregateEndpoint` apontam para agregações das entradas e saídas agrupadas por `productId`. Com elas, a loja deixa de ler todas as movimentações.
- **Pedidos enviados ao vendedor** (L07): módulo pronto `getStoreOrdersModule` (`src/modules/store-orders`), com lista e formulário "Pedidos da loja" no Backoffice do vendedor. O contrato público `storeOrdersFromStore` (create, get, update; `trustedCallers` por padrão, um pedido por `storeOrderId`) recebe o pedido da loja. O vendedor atualiza andamento (`TStoreOrderFulfillmentStatus`: recebido, em separação, enviado, entregue, cancelado) e rastreio. Tipo `IStoreOrder` com os campos do form. A loja aponta para ele em `IMarketplace.storeOrdersEndpoint`.
- **Frete por faixa de CEP** (L08): `TStoreFeature` ganha `"shipping"`. `IStoreSettings` ganha `originZipCode`, `freeShippingAbove`, `shippingRanges` (nova interface `IStoreShippingRange`: faixa de CEP inclusiva, valor e prazo em dias úteis) e o liga e desliga `shippingEnabled`. O módulo `getStoreSettingsModule` mostra esses campos quando recebe `"shipping"` em `features`.
- **Categorias, marcas e ficha técnica** (L15): `IMarketplace.categoriesEndpoint` e `brandsEndpoint`, e `IMarketplace.productFieldMap` (nova interface `IMarketplaceProductFieldMap`), que diz em que campo do produto do vendedor estão categoria, marca, tags, modelo, peso, medidas e propriedades. O formulário de categoria (com hierarquia) fica em `rapida-projects`.

## 3.5.0

### ✨ Novidades

- `IReferralCuration.search` (nova interface `IReferralSearch`): o que buscar nas fontes — `keywords` (ao menos um termo), `categories` com os ids nativos de categoria por fonte e `maxListingsPerQuery`. Substitui a variável `REFERRAL_SEED_KEYWORDS` do `.env` gerado.
- Regra para dado ausente na fonte (tipos `TReferralCriterion`, `TReferralMissingDataPolicy`):
  - `IReferralCuration.missingData`: por critério (`ratingCount`, `rating`, `freeShipping`), `"reject"` ou `"skip"`. Padrão `"reject"`, igual ao comportamento anterior.
  - `IReferralCuration.sourceOverrides`: exceção por fonte, que prevalece nos critérios listados (ex.: tolerar frete desconhecido só na Shopee).
- `IReferralSourceIntegration.defaultDeliveryDays`: prazo assumido para os anúncios da fonte, já que nenhuma API de afiliado informa prazo por item. Sem ele, a fonte perde o desempate `fastestDelivery`.
- `project.schema.json` exige `referralCuration` e ao menos uma fonte em cada `backend[].referralSources` quando `skeleton` é `"referralCommerce"`. Antes o erro só aparecia no gerador.

### 💥 Mudanças que quebram (sem projeto afetado hoje)

- `IReferralCuration.search` é obrigatório.
- `IReferralSourceIntegration` vira união discriminada por `source` (`IShopeeReferralIntegration`, `IAmazonReferralIntegration`, `IMercadoLivreReferralIntegration`), com as chaves de `credentials` de cada programa: Shopee `appId`/`secret`; Amazon `credentialId`/`credentialSecret` e, opcionais, `version`/`marketplace`; Mercado Livre `clientId`/`clientSecret` e, opcional, `mattTool`. Chave desconhecida é rejeitada.
- `affiliateTag` fica opcional na Shopee: a API já devolve o link atribuído à conta dona do AppID. Hoje o gerador não usa o valor; o uso como sub-id depende de confirmar a API com conta real.
- `IScheduledJob.id` passa a ser `TScheduledJobId` (hoje só `"referralPriceSnapshot"`): id digitado errado é rejeitado em vez de cair na frequência padrão sem aviso.
- `IReferralPriceBaseline.minSnapshots` conta dias distintos com captura, não capturas, e a média exclui o dia corrente.

Nenhum projeto em `rapida-projects` usa o skeleton `"referralCommerce"`, então ninguém migra. Requer o `rapida-code-generator` com o suporte a estes campos.

## 3.4.0

### ✨ Novidades

- `skeleton` aceita `"referralCommerce"`: vitrine sem venda própria, com a mesma cara da loja. Cada produto leva, por link de afiliado, para o anúncio na fonte de origem (Shopee, Amazon ou Mercado Livre), onde a compra acontece.
- `IProject.referralCuration` (nova interface `IReferralCuration`): filtros e desempate dos produtos exibidos.
  - Mínimo de avaliações, nota mínima normalizada em 0..1 (0.9 = 4.5/5 = 9/10) e desconto mínimo sobre o preço médio.
  - Preço médio = histórico do próprio anúncio na mesma fonte (`priceBaseline.kind: "sourceHistory"`, `windowDays`, `minSnapshots`).
  - Só frete grátis (`freeShippingOnly`) e ordem de desempate (`tieBreakers`: `fastestDelivery`, `highestCommission`, `lowestPrice`).
  - O mesmo produto em fontes diferentes é identificado só pelo GTIN/EAN.
- `IBackend.referralSources` (nova interface `IReferralSourceIntegration`, tipo `TReferralSource`): credenciais, tag de afiliado e comissão padrão de cada fonte, por ambiente. `"mercadoLivre"` é o catálogo de afiliados; `"mercadoPago"` continua sendo só gateway de pagamento.
- `IBackend.scheduledJobs` (nova interface `IScheduledJob`): frequência (`cron`, `timezone`) dos jobs que o skeleton gera, por `id`. Primeiro id conhecido: `"referralPriceSnapshot"`, a captura de preços do `referralCommerce`.
- Schemas novos `referral-curation.ref.json`, `referral-source-integration.ref.json` e `scheduled-job.ref.json`, ligados em `project.schema.json` e `backend.ref.json`.

Mudança aditiva: nenhum projeto existente precisa migrar.

Requer o `rapida-code-generator` com a PR kunlatek/rapida-code-generator#66 (suporte ao skeleton `"referralCommerce"`).

## 3.3.0

### ✨ Novidades

- `IModule.menuGroup` (`TTranslatable`): módulos com o mesmo grupo aparecem juntos sob esse cabeçalho no menu lateral.
- `IModule.menuDisplay` e `IProject.menu` (`homeGroup`, `flowsGroup`) para organizar o menu lateral.
- Configuração da loja:
  - `IStoreSettings`: identidade, visual (cores em hex, fonte, arredondamento, produtos por página), contato, dados legais, redes, comercial e liga e desliga (`<feature>Enabled`) das funcionalidades opcionais;
  - `IProject.store`: funcionalidades geradas (`features`) e valores iniciais (`defaults`), com `project-store.ref.json` e `store-settings.ref.json`;
  - `IMarketplace.storeSettingsEndpoint`: de onde a loja lê a configuração salva no backoffice do vendedor;
  - `src/modules/store-settings`: primeiro módulo pronto exportado pelo partner (`getStoreSettingsModule`), com contrato `create`, `get` e `update`.
- `IForm.isSingleRecord`: cadastro de registro único por workspace. A tela lê pelo `get`, cria no primeiro salvamento e atualiza depois, sem listagem, sem "novo" e sem endpoint de upsert.
- `EDataType.COLOR` documentado como `"#RRGGBB"`.

### 🐛 Correções

- `form-input.ref.json`: `defaultValue` aceita boolean, como a interface já dizia.

## 3.2.0

### ✨ Novidades

- `skeleton` aceita `"ecommerce"`: loja de um único vendedor, o dono dos dados da instância. `"marketplace"` fica reservado para vários vendedores; até a camada multivendedor existir, o `rapida-code-generator` gera o mesmo núcleo de loja para os dois.
- `IBackend.marketplace` ganha:
  - `sellerWorkspaceId`: a loja só lê produtos, preços e estoque desse workspace;
  - `sellerServiceAuth` (`issuer`, `audience`, `privateKey`, `keyId`): identidade da loja como chamador confiável do vendedor (RFC 7523), para gravar a saída de estoque das vendas aprovadas;
  - `stockOutDefaults`: campos fixos dessa saída de estoque (ex.: `responsibleId` da pessoa padrão do ambiente).
- Nova interface `ISellerServiceAuth`. Schemas `project.schema.json` e `backend.ref.json` atualizados.

Mudança aditiva: nenhum projeto existente precisa migrar.

## 3.1.0

### ✨ Novidades

- `IBackend.marketplace` aceita `productSellingSettingsEndpoint` (opcional): endpoint, na mesma base de `productBaseUrl`, das configurações de venda dos produtos (`productId`, `price`, `isActive`). Com ele, o `rapida-code-generator` passa a mostrar o preço de venda real na vitrine e a calcular o valor do pedido no backend, sem confiar no preço enviado pelo navegador. Sem ele, continua usando `product.price`. Schema `backend.ref.json` atualizado.

Mudança aditiva: nenhum projeto existente precisa migrar.

## 3.0.0

### 💥 Mudança incompatível

- `apiRequest` passa a ser uma **lista** de `IApiRequest` em `IFormInput` (`apiRequest`) e em `IFormButton` (`apiRequest` e `modal.actionButtonApiRequest`). Cada item mantém o formato do objeto de antes, e a ordem da lista é a ordem das chamadas: a seguinte só é tentada se a anterior falhar ou não preencher nenhum campo (chamada reserva). Ex.: CNPJ pela BrasilAPI e, se ela falhar, por outra fonte.
- Schemas `form-input.ref.json` e `form-button.ref.json` exigem array com pelo menos um item. `dataSource` de listas, cards, gráficos, tabelas, grids e kanban continua sendo um único `IApiRequest`.

**Migração:** envolva cada `apiRequest: { ... }` em colchetes, `apiRequest: [{ ... }]`, e o mesmo para `actionButtonApiRequest`.

## 2.4.0

### ✨ Novidades

- `backendComplementaryCode` e `frontendComplementaryCode` de `IBusinessRule` (na regra e nas subregras) aceitam `files`: arquivos novos (`{ path, content }`) que o `rapida-code-generator` cria no projeto gerado quando o `framework` bate com o ativo — por exemplo, testes unitários e fixtures de um motor de regras. `path` é relativo à raiz do projeto gerado, sem `..` e sem caminho absoluto, e a geração falha se o arquivo já existir. Nova interface `IComplementaryFile`; schema `business-rules.ref.json` atualizado.

Mudança aditiva: nenhum projeto existente precisa migrar.

## 2.3.0

### ✨ Novidades

- `backendComplementaryCode` e `frontendComplementaryCode` de `IBusinessRule` (na regra e nas subregras) aceitam `dependencies` e `devDependencies`: pacotes npm que o código complementar usa, no formato nome -> versão exata (ex.: `{ exceljs: "4.4.0" }`). O `rapida-code-generator` soma esses pacotes ao `package.json` do lado correspondente quando o `framework` bate com o ativo. Se o pacote já existir no template com outra versão, mantém a do template e avisa. Schema `business-rules.ref.json` atualizado, só com versões exatas (`1.2.3` ou `1.2.3-beta.1`).

Mudança aditiva: nenhum projeto existente precisa migrar.

## 2.2.0

### ✨ Novidades

- **i18n**: novos tipos `TLanguage` (`"pt-BR" | "en-US" | "es-ES"`) e `TTranslatable` (`string | Partial<Record<TLanguage, string>>`). `IProject.languages` e `IProject.defaultLanguage` (opcionais) declaram os idiomas do projeto. Schemas `language.ref.json` e `translatable.ref.json` adicionados.
- Passam a aceitar `TTranslatable`:
  - `IForm`: `title`/`subtitle`, `label`/`placeholder`/`tooltip` dos elements, `title` de fieldset e de tab.
  - Opções: `label` de `ISelectOption`, `IRadioOption` (radio e radiogroup) e `ICheckboxOption`.
  - `IList`: `title`, `listItems[].label`, `callsToActionMenu[].label` e `callsToActionMenu[].action.request.dialog.{title,message}`.
  - `IModule.title`.
  - `IDataChart`: `title`, `datasets[].label`, `options.plugins.title.text` e `options.scales.{x,y}.title.text`.

### 🐛 Correções

- `storageConfig` do input `WYSIWYG` agora é validado pelo schema (`storage-config.ref.json`, extraído do `form-file` e reutilizado no `form-input`).

Mudança aditiva para quem escreve projetos: `string` continua válida e é tratada como texto no idioma padrão, então nenhum projeto existente precisa migrar. Quem **lê** esses campos (ex.: `rapida-code-generator`) precisa tratar também o mapa por idioma.

## 2.1.0

### ✨ Novidades

- `IFormFile.isProfilePicture` (opcional): marca qual elemento `file` de um form de perfil (`flows.profiles.personProfile`/`companyProfile`) é a foto do usuário. Faz sentido no máximo um por form, e nunca dentro de um `array`. O `rapida-code-generator` usa a flag para exibir a foto no menu do usuário da barra superior. Schema `form-file.ref.json` atualizado.

Mudança aditiva: nenhum projeto existente precisa migrar.

## 2.0.0

Primeira versão publicada desde a 1.19.1 (08/03/2026, commit `27d5b91`). Reúne tudo o que entrou em `main` desde então.

### 💥 Mudanças incompatíveis

Projetos (`IProject`) escritos para a 1.x precisam migrar estes pontos:

- **`IProject.frontend` e `IProject.backend` viraram arrays** (`IFrontend[]`, `IBackend[]`), um item por ambiente. `IFrontend` passou a exigir `environment`, `baseUrl`, `apiBaseUrl` e `isActiveEnvironment`.
- **`flows.invitation`** deixou de ser `boolean` e passou a ser `{ mainUserEmail: string }`.
- **`IPublicContract.permissionedUrls` foi removido.** Agora `access: "anonymous" | "trustedCallers"` é obrigatório. `allowedOrigins` (CORS) é opcional. Chamadores confiáveis são declarados em `IBackend.trustedCallers` (`ITrustedCaller`, JWT de serviço, RFC 7523).
- **`IFormInput.maskRegex` virou `mask`** (`string | string[]`).
- **`IFormInput` com `dataType: WYSIWYG` exige `storageConfig`**. O tipo agora é uma union discriminada.
- **`IStyle` foi reduzido** ao subconjunto que o gerador consome: `themeName`, `colors` (7 campos) e `borders.borderRadius` (antes `radius`), mais `typography` e `shadows`. `src/schemas/project-style-theme.ref.json` foi removido.
- **`IDataChart` foi reestruturado** em interfaces modulares (ver `src/interfaces/data-chart.interface.ts`).
- **`IList.actions[].action.link`** agora é opcional e ganhou o irmão `linkAfterAction`.
- **`index.ts` virou CLI**: `bun index.ts <projeto.ts> [saida.json]`. A dependência de `.env` foi removida, e `src/utils/env.ts` e `env.example` também.

### ✨ Novidades

- `EDataType.CURRENCY` (`"currency"`): valor monetário guardado como decimal (2 casas) e exibido como moeda.
- Componente **kanban** (`IKanban`, `kanban.ref.json`), com `relatedFormId`.
- Elementos de form **checkbox**, **radio** e **switch**. `IForm.subtitle`, `IFormArray.tooltip`, `ISelectOption` exportado.
- **Paginação** em listas (`IList.pagination`). Colunas de `IDataTable` com tipo e formatação.
- Relação **`many-to-one`** em foreign keys de contratos.
- **Notificações e lembretes**: `IProject.notifications` (`INotification`, com `recipients`) e `IForm.reminders` (`IRecordReminder`).
- **Agente de IA**: `skeleton: "aiAgent"` e `"service"`, `IProject.aiAgentConfig` (`IAiAgentConfig`), chave OpenAI com serviço `transcription`, usuário do bot, limites de áudio e `humanHandoff` (escalada com resumo via WhatsApp).
- Integrações `deepseekIntegration`, `openaiIntegration` e `mongodbIntegration`, além de suporte a SQLite e a configuração de WhatsApp no backend.
- `IProject.repositories` (`IProjectRepositories`): repositórios git de destino do código gerado.
- `flows.registrationMethod` e `flows.resetPasswordMethod` (`"link" | "code"`).
- `IFrontend.logoPath`, `faviconPath` e `isSsr`.
- `IPaymentGateway` exportado.
- Novos schemas `.ref.json` para tudo o que está acima, e correção de lacunas antigas de validação. Por exemplo, a chave `"publicContracts?"` em `list`/`kanban.ref.json` nunca era validada.

### 📦 Empacotamento

- O pacote não publica mais `src/constants/`. Até a 1.19.1, esse diretório (ignorado no git, mas coberto por `"files": ["src/"]`) ia junto no tarball.
- O pacote não publica mais `rapidaObject.json`. Ele é a saída local da CLI, montada a partir de qualquer projeto, e podia conter segredos desse projeto.
- Consequência: `src/examples/projects/movieBackoffice.ts` importa `src/constants/secrets/*` e não compila a partir do pacote. Os demais exemplos (forms, lists, modules) continuam utilizáveis.
