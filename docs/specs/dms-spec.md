# Especificação - Document Management System

> Especificação funcional e técnica para orientar a implementação incremental do DMS com Clean Architecture simples no backend e armazenamento local.

## 1. Objetivo

Entregar um sistema web simples para upload, listagem e download de documentos por usuário, com persistência de arquivos em disco local e metadados em memória.

## 2. Escopo

### Dentro do escopo

- Upload de documentos via interface web
- Listagem de documentos com metadados essenciais
- Download de documento por identificador
- Associação de documento a um usuário (owner)
- Backend em Node.js + Express organizado em `routes`, `controllers`, `services` e `repositories`
- Frontend em React consumindo API via prefixo `/api` (proxy do Vite)
- Armazenamento local em `backend/storage` usando `multer` com `diskStorage`
- Testes automatizados básicos para backend com `node:test`

### Fora do escopo

- Armazenamento externo (S3, GCS, etc.)
- Banco de dados relacional ou NoSQL nesta fase
- Versionamento de documentos
- Edição de documentos
- Controle avançado de permissões (RBAC/ACL)
- Autenticação robusta (OAuth/JWT com expiração e refresh)
- Busca full-text de conteúdo interno dos arquivos

## 3. Requisitos funcionais

| ID    | Requisito |
| ----- | --------- |
| RF-01 | O sistema deve permitir que um usuário envie um documento por `multipart/form-data`. |
| RF-02 | O sistema deve validar presença do arquivo e do identificador do dono (`owner`). |
| RF-03 | O sistema deve gerar um identificador único para cada documento enviado. |
| RF-04 | O sistema deve armazenar fisicamente o arquivo em `backend/storage`. |
| RF-05 | O sistema deve registrar metadados do documento em memória após upload bem-sucedido. |
| RF-06 | O sistema deve retornar os metadados do documento criado após upload. |
| RF-07 | O sistema deve listar documentos cadastrados com suporte opcional de filtro por `owner`. |
| RF-08 | O sistema deve permitir download por `id`, retornando o arquivo original com headers adequados. |
| RF-09 | O sistema deve retornar erro 404 quando o documento solicitado não existir. |
| RF-10 | O sistema deve retornar erros de validação em formato JSON consistente. |
| RF-11 | O sistema deve expor endpoint de saúde (`GET /health`). |
| RF-12 | O frontend deve oferecer fluxo de upload, listagem e download consumindo o backend. |

## 4. Requisitos não funcionais

| ID     | Requisito |
| ------ | --------- |
| RNF-01 | O backend deve seguir Clean Architecture simples: `routes -> controllers -> services -> repositories`. |
| RNF-02 | O armazenamento de arquivos deve ser exclusivamente local via `multer.diskStorage`. |
| RNF-03 | Os metadados devem permanecer em memória nesta fase (sem banco de dados). |
| RNF-04 | Configuração deve seguir 12-Factor por variáveis de ambiente (ex.: `PORT`, limites de upload). |
| RNF-05 | O código deve ser JavaScript puro (sem TypeScript nesta fase). |
| RNF-06 | O sistema deve responder erros com status HTTP apropriado e payload JSON claro. |
| RNF-07 | O sistema deve manter baixo acoplamento entre camadas e responsabilidade única por módulo. |
| RNF-08 | Os testes backend devem rodar com o runner nativo `node:test`. |

## 5. Modelo de dados (metadados do documento)

### Entidade: DocumentMetadata

| Campo         | Tipo   | Obrigatório | Descrição |
| ------------- | ------ | ----------- | --------- |
| id            | string | Sim         | Identificador único do documento. |
| originalName  | string | Sim         | Nome original do arquivo enviado pelo usuário. |
| storedName    | string | Sim         | Nome físico do arquivo no storage local. |
| mimeType      | string | Sim         | Tipo MIME recebido no upload. |
| size          | number | Sim         | Tamanho do arquivo em bytes. |
| storagePath   | string | Sim         | Caminho relativo para o arquivo em `backend/storage`. |
| uploadedAt    | string | Sim         | Data/hora do upload em ISO 8601 UTC. |
| owner         | string | Sim         | Identificador do usuário dono do documento. |

### Regras de consistência

- `id` deve ser único por documento.
- `size` deve ser maior que 0.
- `uploadedAt` deve ser atribuído pelo backend no momento do upload.
- `storagePath` deve apontar para arquivo existente no filesystem após persistência.
- `owner` não pode ser vazio.

## 6. Contratos de API

Base URL (backend): `/api`

### 6.1 `GET /health`

Objetivo: verificar disponibilidade da API.

Resposta de sucesso (`200`):

```json
{
  "status": "ok"
}
```

### 6.2 `POST /upload`

Objetivo: receber e persistir um documento.

`Content-Type`: `multipart/form-data`

Campos esperados:

- `file` (binary, obrigatório): arquivo a ser enviado.
- `owner` (string, obrigatório): identificador do dono.

Resposta de sucesso (`201`):

```json
{
  "id": "doc_01JABCDE12345",
  "originalName": "contrato.pdf",
  "storedName": "1722868172000-contrato.pdf",
  "mimeType": "application/pdf",
  "size": 84521,
  "storagePath": "storage/1722868172000-contrato.pdf",
  "uploadedAt": "2026-08-05T12:00:00.000Z",
  "owner": "user-123"
}
```

Respostas de erro:

- `400 Bad Request`:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Campos inválidos",
    "details": [
      "file é obrigatório",
      "owner é obrigatório"
    ]
  }
}
```

- `413 Payload Too Large` (quando limite configurado for excedido):

```json
{
  "error": {
    "code": "FILE_TOO_LARGE",
    "message": "Arquivo excede o limite permitido"
  }
}
```

- `500 Internal Server Error`:

```json
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "Falha ao processar upload"
  }
}
```

### 6.3 `GET /documents`

Objetivo: listar metadados de documentos.

Parâmetros de query opcionais:

- `owner` (string): filtra documentos por dono.

Resposta de sucesso (`200`):

```json
[
  {
    "id": "doc_01JABCDE12345",
    "originalName": "contrato.pdf",
    "storedName": "1722868172000-contrato.pdf",
    "mimeType": "application/pdf",
    "size": 84521,
    "storagePath": "storage/1722868172000-contrato.pdf",
    "uploadedAt": "2026-08-05T12:00:00.000Z",
    "owner": "user-123"
  }
]
```

Resposta de erro:

- `500 Internal Server Error`:

```json
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "Falha ao listar documentos"
  }
}
```

### 6.4 `GET /documents/:id/download`

Objetivo: baixar arquivo do documento por identificador.

Parâmetros de rota:

- `id` (string, obrigatório): identificador do documento.

Resposta de sucesso (`200`):

- Corpo binário do arquivo.
- Headers esperados:

  - `Content-Type`: tipo MIME do arquivo.
  - `Content-Disposition`: `attachment; filename="<originalName>"`

Respostas de erro:

- `404 Not Found`:

```json
{
  "error": {
    "code": "DOCUMENT_NOT_FOUND",
    "message": "Documento não encontrado"
  }
}
```

- `500 Internal Server Error`:

```json
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "Falha ao realizar download"
  }
}
```

## 7. Decisões arquiteturais

### 7.1 Backend (Clean Architecture simples)

Estrutura em `backend/src`:

- `routes/`: define endpoints e encaminha para controllers.
- `controllers/`: interpreta request HTTP, valida entrada simples, chama services e formata response.
- `services/`: contém regras de negócio (casos de uso) e orquestra repositories.
- `repositories/`: abstrai persistência local (filesystem) e metadados em memória.

Dependências permitidas:

- `routes` depende de `controllers`.
- `controllers` depende de `services`.
- `services` depende de `repositories`.
- `repositories` depende de bibliotecas de infraestrutura (filesystem, multer, path).

Dependências proibidas:

- `repositories` não deve depender de `services`, `controllers` ou `routes`.
- `services` não deve depender de `controllers` ou `routes`.

### 7.2 Estratégia de armazenamento

- Arquivos: persistidos localmente em `backend/storage` com `multer.diskStorage`.
- Metadados: mantidos em coleção em memória dentro de repositório específico.
- Implicação conhecida: reinício do servidor limpa metadados em memória; arquivos físicos permanecem em disco.

### 7.3 Fronteiras de validação e erro

- Controllers: validações de formato/presença de campos e mapeamento para HTTP status.
- Services: validações de regra de negócio (ex.: documento inexistente para download).
- Repositories: tratamento de falhas de I/O e propagação de erros para camadas superiores.

### 7.4 Frontend

- Componentes React funcionais com hooks.
- Serviços de API em `frontend/src/services` com `fetch` usando `/api`.
- Páginas/componentes para upload, listagem e ação de download.

## 8. Plano de execução

1. Definir contratos e estrutura de pastas
- Criar/confirmar módulos de `routes`, `controllers`, `services`, `repositories`.
- Padronizar formato de erro JSON e códigos de resposta.

2. Implementar infraestrutura de upload local
- Configurar `multer` com `diskStorage` apontando para `backend/storage`.
- Definir limites de arquivo por variável de ambiente.

3. Implementar repositórios
- Repositório de metadados em memória: `create`, `findAll`, `findById`, `findByOwner`.
- Repositório de arquivos: resolução de caminho, leitura para download.

4. Implementar serviços (regras de negócio)
- `uploadDocument`: gerar id, consolidar metadados e persistir.
- `listDocuments`: retornar lista total ou filtrada por owner.
- `downloadDocument`: localizar documento, validar existência e retornar referência de arquivo.

5. Implementar controllers e rotas
- Rotas: `POST /upload`, `GET /documents`, `GET /documents/:id/download`, `GET /health`.
- Controllers com validação básica e mapeamento de erros para HTTP.

6. Integrar frontend ao backend
- Serviço HTTP no frontend para upload/listagem/download.
- Tela com formulário de upload e listagem de documentos com ação de download.

7. Testar backend
- Testes de fumaça e testes de contrato para endpoints principais.
- Casos de erro: validação, documento inexistente, limite de upload.

8. Validar comportamento fim a fim
- Verificar upload real no filesystem local.
- Verificar listagem e download do arquivo persistido.

9. Documentar uso e limitações
- Atualizar README com variáveis de ambiente, execução e limitações de metadados em memória.

## 9. Critérios de aceite

- Upload retorna `201` com metadados completos e arquivo persistido localmente.
- Listagem retorna documentos cadastrados e aceita filtro por `owner`.
- Download retorna arquivo correto por `id` com headers de anexo.
- Erros seguem padrão JSON acordado com status HTTP adequado.
- Código backend respeita separação de camadas da Clean Architecture simples.
- Não há uso de armazenamento externo.

## 10. Riscos e limitações conhecidas

- Metadados em memória são perdidos em reinício do processo.
- Possível divergência entre arquivos em disco e índice em memória após restart.
- Sem autenticação forte nesta fase, `owner` é informacional.
- Sem versionamento e sem exclusão de documentos nesta entrega inicial.
