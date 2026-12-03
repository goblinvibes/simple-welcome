# NADO TAG

Aplicativo web mobile-first para fotografar ou selecionar etiquetas e extrair **Modelo, Cor e Chassi**.

## Desenvolvimento

```sh
npm install
npm run dev
```

## Leitura por IA visual

A tela usa uma Server Function do TanStack Start para enviar cada imagem à API de visão da OpenAI. A chave fica somente no servidor e nunca deve ser colocada no frontend ou commitada no GitHub.

Configure estas variáveis no ambiente de servidor da hospedagem/Lovable:

- `OPENAI_API_KEY`: chave secreta da API.
- `OPENAI_VISION_MODEL` (opcional): modelo de visão; padrão `gpt-4.1-mini`.

Depois de salvar as variáveis, reinicie ou publique novamente o projeto. A leitura por IA não funciona em uma prévia estática que não execute as funções de servidor.

A IA deve extrair somente:
- `Model`: valor ao lado do rótulo Model.
- `Color`: valor ao lado do rótulo Color.
- `Frame No.`: número impresso abaixo do código de barras na linha Frame No.

Ela também classifica etiqueta branca como K-03 e amarela como C2. Campos incertos ficam vazios para conferência. Fotos são enviadas ao provedor de IA para análise; o NADO TAG não as salva em um banco de dados nesta versão.

## Segurança

Nunca publique `OPENAI_API_KEY` em arquivos do frontend, no GitHub ou em mensagens. Configure-a somente como segredo/variável de ambiente no servidor.
