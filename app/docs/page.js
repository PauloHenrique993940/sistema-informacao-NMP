export const metadata = { title: 'Documentação da API — Swagger' };

// Página estática que carrega o Swagger UI via CDN e aponta para /api/docs (spec OpenAPI).
export default function ApiDocsPage() {
  return (
    <>
      <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
      <div id="swagger-ui" />
      <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
      <script
        dangerouslySetInnerHTML={{
          __html: `
            window.onload = function () {
              window.ui = SwaggerUIBundle({
                url: '/api/docs',
                dom_id: '#swagger-ui',
                presets: [SwaggerUIBundle.presets.apis],
              });
            };
          `,
        }}
      />
    </>
  );
}
