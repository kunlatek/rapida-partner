# Guia da DSL Rapida para IA escrever um `IProject`

Este guia é para quem vai escrever um `IProject` (uma IA ou uma pessoa) sem ninguém explicando a DSL. Ele vai no pacote npm (`node_modules/rapida-partner/docs/llm-guide.md`). Os blocos marcados com `schema=` são conferidos por teste contra os JSON Schemas do pacote: se o contrato mudar e o exemplo ficar para trás, o teste falha.

A fonte da verdade é o contrato: `src/interfaces/` (tipos) e `src/schemas/` (validação). O guia só diz por onde começar. Na dúvida sobre um campo, leia o comentário dele na interface.

## 1. Modelo mental

```
IProject
├── flows            autenticação, permissão, cadastro, perfis (telas e rotas prontas, sem escrever form)
├── frontend[]       onde o front roda (um item por ambiente)
├── backend[]        API, banco, storage, e-mail (um item por ambiente)
└── modules[]        IModule: um item do menu
    └── components[] o que o módulo mostra
        ├── form     IForm: formulário de cadastro/edição
        ├── list     IList: listagem com filtros e ações por linha
        ├── kanban, dataChart, dataStat, dataTable, dataGrid, dataDetail, dataCard, panel
        └── cada form e cada list tem contracts[]
```

- `elements[]` (do form) são os campos: `input`, `numeric`, `datepicker`, `select`, `autocomplete`, `file`, `switch`, `checkbox`, `radiogroup`, `pattern`, `mapPoint`, `button`; e os agrupadores `fieldset`, `tab` e `array`.
- `contracts[]` é o que o gerador usa para criar a API: cada contrato vira uma entidade no banco (`request.entity`), com rotas em `endpoint`, nas `actions` listadas, e os campos em `request.fields`. O form grava por esse contrato; a lista lê por ele.
- O gerador entrega, a partir do `IProject`: o front Angular (Flowbite), a API Nest com MongoDB e, se `e2e` estiver ligado, os specs Playwright. O contrato é um só: nada se escreve à mão no código gerado.

## 2. O que o gerador suporta

Fonte: `src/utils/support-matrix.ts`. Use só a coluna "suportado" como opção normal.

| Campo | Suportado | Experimental (a montagem avisa) | Em andamento |
|---|---|---|---|
| `frontend[].framework` | `angular` | `reactnative` | |
| `frontend[].uiKit` | `flowbite` | | |
| `backend[].framework` | `nest` | | |
| `backend[].database.provider` | `mongodb` | | |
| `backend[].storage.provider` | `gcs` | `s3` | |
| `backend[].marketplace.paymentGateways[].provider` | `mercadoPago` | | `asaas` |
| `e2e.framework` | `playwright` | | |
| `skeleton` | `backoffice`, `aiAgent`, `ecommerce`, `referralCommerce` | `marketplace`, `service`, `landingPage` | `courier` |
| `aiAgentConfig.infrastructure.messengers` | `whatsapp` | `telegram` | |
| `deepseekIntegration[].service` | `chat`, `cost` | | |
| `openaiIntegration[].service` | `chat`, `transcription` | | |
| `mongodbIntegration[].service` | `cost` | | |

Também são experimentais, e a montagem avisa: `IBackend.service` e `IForm.sendMessage` (o gerador não os lê). Um valor que não está nesta tabela e não está no tipo foi removido do contrato: não o use (o `tsc` e a validação recusam).

Qual skeleton usar: `backoffice` para painel administrativo (e também para o agente de IA, que é o mesmo painel mais `aiAgentConfig`); `ecommerce` para loja de um vendedor; `referralCommerce` para vitrine com link de afiliado. Na dúvida, `backoffice`.

## 3. Receita mínima de backoffice

Autenticação, permissão, um form com lista e uma relação por autocomplete (`optionsApi`). É um `IProject` completo e válido: copie, troque os nomes e cresça a partir dele. Três pontos são exigidos pelo gerador mesmo que o projeto não os use: `flows.profiles` (com `authentication`, o gerador recusa o projeto sem ele), o sufixo `/api/v1` em `apiBaseUrl` e `baseUrl` (a API gerada usa esse prefixo; sem ele o login da tela dá 404) e `backend.storage` (sem ele a API gerada não compila, por causa de `@google-cloud/storage`).

```json schema=project.schema.json
{
  "id": "libraryBackoffice",
  "title": "Biblioteca",
  "description": "Cadastro de autores e livros.",
  "skeleton": "backoffice",
  "flows": {
    "authentication": true,
    "permission": true,
    "registration": true,
    "profiles": {
      "personProfile": {
        "componentType": "form",
        "id": "personForm",
        "title": "Pessoa",
        "guards": "isAuthorized",
        "elements": [
          { "type": "input", "dataType": "text", "name": "name", "label": "Nome", "isRequired": true }
        ],
        "contracts": [
          {
            "id": "people",
            "endpoint": "/people",
            "actions": ["create", "get", "getById", "update", "softDelete"],
            "request": {
              "entity": "people",
              "description": "",
              "fields": [{ "name": "name", "dataType": "text", "isRequired": true, "maxSize": 255 }]
            }
          }
        ]
      },
      "companyProfile": {
        "componentType": "form",
        "id": "companyForm",
        "title": "Empresa",
        "guards": "isAuthorized",
        "elements": [
          { "type": "input", "dataType": "text", "name": "name", "label": "Nome", "isRequired": true }
        ],
        "contracts": [
          {
            "id": "companies",
            "endpoint": "/companies",
            "actions": ["create", "get", "getById", "update", "softDelete"],
            "request": {
              "entity": "companies",
              "description": "",
              "fields": [{ "name": "name", "dataType": "text", "isRequired": true, "maxSize": 255 }]
            }
          }
        ]
      }
    }
  },
  "frontend": [
    {
      "environment": "dev",
      "baseUrl": "http://localhost:4200",
      "apiBaseUrl": "http://localhost:3000/api/v1",
      "isActiveEnvironment": true,
      "framework": "angular",
      "uiKit": "flowbite"
    }
  ],
  "backend": [
    {
      "environment": "dev",
      "baseUrl": "http://localhost:3000/api/v1",
      "isActiveEnvironment": true,
      "framework": "nest",
      "jwtSecret": "<vem de src/constants/secrets, nunca literal>",
      "database": {
        "provider": "mongodb",
        "connectionString": "<vem de src/constants/secrets>",
        "credentials": {
          "databaseName": "library-v1",
          "username": "<vem de src/constants/secrets>",
          "password": "<vem de src/constants/secrets>",
          "host": "<vem de src/constants/secrets>"
        }
      },
      "storage": {
        "provider": "gcs",
        "credentials": {
          "clientEmail": "<vem de src/constants/secrets>",
          "privateKey": "<vem de src/constants/secrets>",
          "projectId": "<vem de src/constants/secrets>"
        },
        "publicBucketName": "<nome do bucket público>",
        "privateBucketName": "<nome do bucket privado>"
      }
    }
  ],
  "modules": [
    {
      "id": "libraryModule",
      "title": "Biblioteca",
      "icon": "book",
      "components": [
        {
          "componentType": "form",
          "id": "authorForm",
          "title": "Gerenciar autor",
          "guards": "isAuthorized",
          "elements": [
            { "type": "input", "dataType": "text", "name": "name", "label": "Nome", "isRequired": true }
          ],
          "contracts": [
            {
              "id": "authors",
              "endpoint": "/authors",
              "actions": ["create", "get", "getById", "update", "softDelete"],
              "request": {
                "entity": "authors",
                "description": "",
                "fields": [{ "name": "name", "dataType": "text", "isRequired": true, "maxSize": 255 }]
              }
            }
          ]
        },
        {
          "componentType": "form",
          "id": "bookForm",
          "title": "Gerenciar livro",
          "guards": "isAuthorized",
          "elements": [
            { "type": "input", "dataType": "text", "name": "title", "label": "Título", "isRequired": true },
            {
              "type": "autocomplete",
              "dataType": "uniqueidentifier",
              "name": "authorsId",
              "label": "Autores",
              "isMultiple": true,
              "isRequired": true,
              "optionsApi": {
                "endpoint": "/api/authors",
                "labelField": ["name"],
                "valueField": "_id",
                "paramsToFilter": ["name"],
                "paramType": "query",
                "relatedEntity": "authors"
              }
            }
          ],
          "contracts": [
            {
              "id": "books",
              "endpoint": "/books",
              "actions": ["create", "get", "getById", "update", "softDelete"],
              "request": {
                "entity": "books",
                "description": "",
                "fields": [
                  { "name": "title", "dataType": "text", "isRequired": true, "maxSize": 255 },
                  { "name": "authorsId", "dataType": "uniqueidentifier", "isRequired": true }
                ]
              }
            }
          ]
        },
        {
          "componentType": "list",
          "id": "bookList",
          "title": "Lista de livros",
          "guards": ["isAuthorized"],
          "dataSource": { "endpoint": "/books", "paramType": "query", "hasAuthentication": true },
          "listItems": [{ "property": "title", "type": "title", "label": "Título", "dataType": "nvarchar" }],
          "callsToActionMenu": [
            { "label": "Editar", "icon": "pencil", "action": { "link": { "endpoint": "/books", "propertiesAsPathParam": ["_id"] } } }
          ],
          "contracts": [
            {
              "id": "books",
              "endpoint": "/books",
              "actions": ["get"],
              "request": { "entity": "books", "description": "", "fields": [{ "name": "title", "dataType": "text" }] }
            }
          ]
        }
      ]
    }
  ]
}
```

Os mesmos objetos, escritos em TypeScript, têm tipo: `EDataType.TEXT` no lugar de `"text"`, e cada form, lista e módulo vai num arquivo próprio que o `IProject` importa (ver "Convenções"). Para montar e validar:

```bash
bun index.ts ./src/examples/projects/movieBackoffice.ts ./rapidaObject.json
```

O exemplo importa `src/constants/secrets/*`, que não está no git nem no npm: num clone limpo o comando falha com `Cannot find module '../../constants/secrets/ai'`. Crie esses arquivos com valores seus antes de montar. O `apiBaseUrl` do exemplo não leva o `/api/v1`; na receita acima ele leva, e é ela que vale.

O exemplo completo e comentado está em `src/examples/projects/movieBackoffice.ts` (forms em `src/examples/components/forms/`, listas em `src/examples/components/lists/`).

Um campo isolado também é conferido pelo schema dele. Um autocomplete que lê outra entidade:

```json schema=form-autocomplete.ref.json
{
  "type": "autocomplete",
  "dataType": "uniqueidentifier",
  "name": "publisherId",
  "label": "Editora",
  "isRequired": true,
  "optionsApi": {
    "endpoint": "/api/publishers",
    "labelField": ["name"],
    "valueField": "_id",
    "paramsToFilter": ["name"],
    "paramType": "query",
    "relatedEntity": "publishers"
  }
}
```

### Campo calculado (`calculated`)

Use `calculated` em `numeric` ou `datepicker` para calcular um valor por fórmula. A opção não se aplica a `input` nem a `select`. Escolha como tratar o valor informado pelo usuário:

- **Cálculo automático** (padrão): a tela desabilita o campo e recalcula o valor ao vivo. Ao criar ou editar, a API ignora o valor enviado para esse campo e aplica a fórmula quando `when` permite.
- **Valor inicial editável** (`onlyWhenEmpty: true`): o campo continua editável. A fórmula só preenche o campo vazio quando `when` permite. A API preserva o valor informado, inclusive `0`. Se a edição omitir o campo, a API considera o valor já salvo.

Para definir a fórmula e as condições:

- `formula`: nomes de campos do mesmo form (só do nível principal) e números, com `+ - * /` e parênteses; `soma(<campo array>, <expressão sobre os campos do item>)`; no `datepicker`, `<campo de data> + N dias`. Um nome que não existe no form faz a geração falhar.
- `when` (opcional): a fórmula só vale quando as condições dão verdadeiro. As condições são lidas em ordem e ligadas pelo `logicalOperator` da condição anterior: `"||"` é "ou"; ausente, `"&&"`, `"!"` e `"nor"` são "e". Não há parênteses, e o "e" é resolvido antes do "ou". `key` é um campo do form; `array` não é aceito. Sem `when`, a fórmula vale sempre.

Valor de um pedido, somando os itens menos o desconto:

```json schema=form-numeric.ref.json
{
  "type": "numeric",
  "name": "totalValue",
  "label": "Valor total",
  "prefix": "R$ ",
  "decimalScale": 2,
  "calculated": { "formula": "soma(items, quantity * unitPrice) - discount" }
}
```

Data de retorno dois dias depois do envio, só se o pedido foi enviado e só quando ainda está vazia:

```json schema=form-datepicker.ref.json
{
  "type": "datepicker",
  "name": "nextFollowUpDate",
  "label": "Retorno",
  "calculated": {
    "formula": "sentDate + 2 dias",
    "when": [{ "key": "status", "value": "sent", "comparisonOperator": "===" }],
    "onlyWhenEmpty": true
  }
}
```

### Ciclo de vida do registro (`statusFlow`)

Use `statusFlow` num form para descrever o ciclo de vida do registro: em que situação ele nasce, para onde pode ir, o que precisa estar preenchido para entrar numa situação, quando fica travado e quais campos só o sistema escreve. `field` (o campo do form que guarda a situação) é obrigatório, e ao menos uma das cinco partes abaixo também:

- `startsAt`: situação em que todo registro novo começa.
- `moves`: para cada situação de origem, as situações de destino permitidas. Sem `moves`, qualquer transição vale.
- `requires`: lista de exigências. Cada uma tem `enteringAny` (as situações que disparam a exigência), `fields` (campos do mesmo form que precisam estar preenchidos), `message` (opcional, texto da recusa, aceita tradução por idioma) e `when` (opcional, condições; sem `when`, vale sempre).
- `lockedIn`: situações em que o registro não muda nem é excluído.
- `systemOnly`: campos que só o sistema escreve; o que vier do cliente é descartado.

Os nomes de situação devem existir nas opções do campo `field`, e os campos citados devem existir no form.

Atenção: o gerador ainda não aplica o `statusFlow` (acompanhe em kunlatek/rapida-code-generator#393). Até lá, declarar o campo passa na montagem, mas não muda o sistema gerado. Quando o gerador passar a ler o campo, a API recusará com 400 a transição não listada e a mudança sem os campos exigidos, e responderá 409 a alteração ou exclusão de um registro travado.

Orçamento que nasce em rascunho, só vai ao cliente com o laudo assinado e trava depois de enviado:

```json schema=form.ref.json
{
  "componentType": "form",
  "id": "quoteForm",
  "title": "Orçamento",
  "elements": [
    {
      "type": "select",
      "dataType": "text",
      "name": "status",
      "label": "Situação",
      "options": [
        { "label": "Rascunho", "value": "draft" },
        { "label": "Enviado", "value": "sent" },
        { "label": "Aprovado", "value": "approved" },
        { "label": "Recusado", "value": "rejected" }
      ]
    },
    { "type": "input", "dataType": "text", "name": "technicalReportSignedAt", "label": "Laudo assinado em" }
  ],
  "contracts": [
    { "id": "quotes", "endpoint": "/quotes", "actions": ["create", "get"], "request": { "entity": "quotes", "fields": [] } }
  ],
  "statusFlow": {
    "field": "status",
    "startsAt": "draft",
    "moves": { "draft": ["sent"], "sent": ["approved", "rejected"] },
    "requires": [
      {
        "enteringAny": ["sent"],
        "fields": ["technicalReportSignedAt"],
        "message": { "pt-BR": "O orçamento só vai ao cliente com o laudo assinado", "en-US": "The quote can only go to the customer with the signed report" }
      }
    ],
    "lockedIn": ["sent", "approved", "rejected"],
    "systemOnly": ["status"]
  }
}
```

## 4. Convenções

- **Idioma:** ids, nomes de campo, entidades e endpoints em inglês; textos que o usuário lê (`title`, `label`, `placeholder`, `tooltip`, `userStory`, `description` de regra) em português. Para os textos legíveis em regras, propósito de tela e ajuda, vale a convenção da kunlatek/rapida-partner#126 (texto legível por quem não programa); este guia não a repete.
- **Ids:** o `id` de um componente é o nome do arquivo sem o ponto, `<nome><Tipo>` (ex.: `book.form.ts` exporta `bookForm`, com `id: "bookForm"`); o de um módulo, `<nome>Module`.
- **`contracts[].endpoint` é sempre literal**, com barra no início (`"/books"`). Nunca derive de outro valor. O `dataSource.endpoint` e o `optionsApi.endpoint` apontam para um endpoint que algum contrato do projeto declara (no `optionsApi` o exemplo usa o prefixo `/api`, como em `"/api/authors"`), e o `optionsApi.relatedEntity` é o `request.entity` dele.
- **Reaproveite antes de criar:** quem monta projetos reais guarda forms, listas e módulos reutilizáveis em `rapida-projects/src/components/**/generic` e `src/modules/generic`. Procure ali (e por nomes parecidos) antes de escrever um form novo. O `rapida-partner` guarda só o contrato e os exemplos desta pasta.
- **Nada de segredo literal.** Senhas, tokens e chaves vêm de `src/constants/secrets/` do `rapida-projects` (que lê o ambiente), nunca de uma string no `IProject`. Os valores `"<vem de ...>"` dos blocos acima são marcadores de exemplo.
- **Um tipo por arquivo, sem `any`.** O `IProject` é tipado; deixe o compilador (`tsc`) acusar o campo errado antes da montagem.
- **Permissão e dono dos dados:** com `flows.authentication` e `flows.permission`, os registros ficam no workspace de quem os criou. Não declare campo `workspaceId` nem `createdBy`: o gerador os injeta.

## 5. Erros comuns e como ler o diagnóstico da montagem

A montagem (`bun index.ts <projeto.ts> [saida.json]`) tem três saídas:

1. **Erro de tipo** (no editor ou em `tsc --noEmit`): um valor que o contrato não aceita. Corrija no projeto.
2. **`Generated JSON validation failed.`**, precedida de uma lista de erros do `ajv`. Cada item tem:
   - `instancePath`: onde está o problema no JSON gerado (ex.: `/modules/0/components/1/elements/2/optionsApi`);
   - `keyword` e `message`: o que falhou (`required`, `enum`, `additionalProperties`, `type`);
   - `params`: o detalhe (qual campo falta em `missingProperty`, qual chave sobra em `additionalProperty`, quais valores valem em `allowedValues`).

   Siga o `instancePath` pelos índices (`modules[0].components[1]...`) até o objeto. `additionalProperty` quase sempre é um campo com o nome errado ou posto no elemento errado.

   Elementos de form e componentes são uniões (`oneOf`): o `ajv` lista os erros de **todas** as alternativas, então um único campo errado vem com vários itens `keyword: "const"` ("must be equal to constant") de alternativas que não são a sua. Ignore esses, e leia o erro do tipo que você escreveu (o que tem `required`, `additionalProperties` ou `enum`). A saída é impressa em formato de objeto, não JSON; o `instancePath` é a primeira pista.
3. **`Aviso: ...`**: a montagem passou, mas há algo suspeito (valor experimental, ou uma lista/form que cita um campo que não existe). Não falha, mas aponta defeito que só apareceria em runtime: leia todos.

Erros que mais aparecem:

| Sintoma | Causa provável |
|---|---|
| `must have required property 'contracts'` | form ou lista sem `contracts` |
| `must be equal to one of the allowed values` em `framework`, `provider`, `skeleton` | valor fora da tabela da seção 2 |
| `must NOT have additional properties` | campo inventado ou no lugar errado; confira a interface do elemento |
| `Aviso:` de `quickFilters`, `tabs.property`, `columnGroup` ou similares | a lista cita um filtro, coluna ou grupo que não existe nela ou no form do módulo |
| 404 ao abrir uma lista ou um autocomplete | `endpoint` sem contrato correspondente (hoje a montagem não acusa) |

## 6. Exemplos de referência

- Neste pacote: `src/examples/projects/movieBackoffice.ts` e os componentes de `src/examples/components/`.
- No `rapida-projects`: `src/projects/**` (sistemas reais) e o corpus de exemplos requisito → `IProject` da kunlatek/rapida-projects#339.
