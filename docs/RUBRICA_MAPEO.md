# Mapeo contra la rubrica

| Criterio | Implementacion del proyecto |
| --- | --- |
| Cuenta AWS y capa gratuita | Usa Lambda 128 MB, API Gateway HTTP, DynamoDB `PAY_PER_REQUEST`, S3 y CloudFront `PriceClass_100`. |
| Despliegue accesible | CloudFront publica el frontend con HTTPS y API Gateway expone el backend. |
| Servicio de computo AWS | Lambda Node.js 20 con arquitectura ARM64 para bajo costo. |
| Configuracion DynamoDB | Tabla con partition key `id`, cifrado administrado y facturacion bajo demanda. |
| CRUD DynamoDB | `POST /items`, `GET /items`, `GET /items/{id}`, `PUT /items/{id}`, `DELETE /items/{id}`. |
| Manejo de errores | Respuestas JSON con codigos HTTP, validaciones y mensajes para el usuario. |
| CREATE | Formulario con validacion y almacenamiento en DynamoDB. |
| READ | Listado con busqueda, paginacion y actualizacion manual. |
| UPDATE | Precarga datos en el formulario y usa `If-Match` con version para concurrencia. |
| DELETE | Confirmacion explicita, eliminacion en DynamoDB y actualizacion visual inmediata. |
| IAM | Rol Lambda con permisos limitados a acciones necesarias sobre una tabla. |
| Seguridad app | HTTPS, S3 privado con OAC, CORS controlado, validacion y cabeceras de seguridad. |
| Documentacion | README, arquitectura Mermaid, comandos, evidencias, limpieza y mapeo de rubrica. |
| Sustentacion | El flujo permite demostrar arquitectura, decisiones tecnicas y operaciones CRUD en vivo. |
