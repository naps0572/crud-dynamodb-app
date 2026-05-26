# CRUD AWS con DynamoDB

Aplicacion web serverless para cumplir la rubrica de CRUD en AWS usando capa gratuita: frontend estatico en S3 + CloudFront, API Gateway HTTP, AWS Lambda y Amazon DynamoDB.

## Enlace desplegado

- Aplicacion web: https://d1akwuk2e9y1vm.cloudfront.net/

## Arquitectura

```mermaid
flowchart LR
  U["Usuario"] --> CF["CloudFront HTTPS"]
  CF --> S3["S3 privado: frontend"]
  U --> API["API Gateway HTTP"]
  API --> L["Lambda Node.js"]
  L --> DDB["DynamoDB PAY_PER_REQUEST"]
  L --> CW["CloudWatch Logs"]
```

Servicios usados:

- **Amazon DynamoDB**: tabla `ItemsTable` con partition key `id`.
- **AWS Lambda**: computo serverless para las operaciones CRUD.
- **Amazon API Gateway HTTP API**: expone endpoints REST con CORS.
- **Amazon S3 + CloudFront**: publica el frontend por HTTPS.
- **IAM**: permisos minimos de Lambda solo sobre la tabla DynamoDB.

## Funcionalidades

- Crear productos con validacion de nombre, categoria, precio y stock.
- Listar productos desde DynamoDB con busqueda y paginacion.
- Actualizar productos con precarga de datos y control de concurrencia por `version` + `If-Match`.
- Eliminar productos con confirmacion explicita.
- Manejo de errores con mensajes claros para el usuario.
- Cabeceras de seguridad basicas y HTTPS mediante CloudFront.

## Requisitos

- Cuenta AWS con capa gratuita activa.
- AWS CLI instalado y configurado: `aws configure`.
- AWS SAM CLI instalado.
- Node.js 20 o superior.
- PowerShell para usar los scripts de despliegue incluidos.

Instalacion recomendada en Windows:

- AWS CLI: https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html
- AWS SAM CLI: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html
- Node.js: https://nodejs.org/

## Instalacion local

```powershell
npm install
npm test
```

Para probar el frontend localmente, actualiza `frontend/config.js` con la URL de tu API desplegada y abre `frontend/index.html`.

## Despliegue paso a paso

1. Verifica herramientas:

   ```powershell
   aws --version
   sam --version
   node --version
   ```

2. Configura credenciales AWS sin guardarlas en el codigo:

   ```powershell
   aws configure
   aws sts get-caller-identity
   ```

3. Instala dependencias:

   ```powershell
   npm install
   ```

4. Despliega la infraestructura:

   ```powershell
   sam build
   sam deploy --guided --stack-name crud-dynamodb-rubrica --region us-east-1 --capabilities CAPABILITY_IAM
   ```

   En `sam deploy --guided`, puedes aceptar los valores por defecto. Guarda la configuracion cuando SAM lo pregunte.

5. Publica el frontend en S3:

   ```powershell
   .\scripts\deploy-frontend.ps1 -StackName crud-dynamodb-rubrica -Region us-east-1
   ```

6. Consulta las URLs del despliegue:

   ```powershell
   aws cloudformation describe-stacks --stack-name crud-dynamodb-rubrica --region us-east-1 --query "Stacks[0].Outputs"
   ```

   Entrega el valor de `FrontendUrl` como enlace de la aplicacion.

## Subir a GitHub

El repositorio local ya puede versionarse con Git. Ejecuta:

```powershell
git status
git add .
git commit -m "CRUD serverless AWS DynamoDB"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/TU_REPOSITORIO.git
git push -u origin main
```

Si ya creaste el remoto antes, reemplaza la URL con:

```powershell
git remote set-url origin https://github.com/TU_USUARIO/TU_REPOSITORIO.git
```

## Endpoints del API

| Metodo | Ruta | Descripcion |
| --- | --- | --- |
| `GET` | `/health` | Verifica estado del API |
| `GET` | `/items?search=&limit=20&nextToken=` | Lista productos |
| `GET` | `/items/{id}` | Consulta un producto |
| `POST` | `/items` | Crea un producto |
| `PUT` | `/items/{id}` | Actualiza un producto |
| `DELETE` | `/items/{id}` | Elimina un producto |

Ejemplo de creacion:

```powershell
$api = "https://TU_API.execute-api.us-east-1.amazonaws.com"
Invoke-RestMethod -Method Post -Uri "$api/items" -ContentType "application/json" -Body '{
  "name": "Laptop Dell",
  "category": "Tecnologia",
  "description": "Equipo para laboratorio",
  "price": 3500000,
  "stock": 5
}'
```

## Evidencias sugeridas para la sustentacion

- Captura de CloudFormation con el stack en `CREATE_COMPLETE`.
- Captura de la tabla DynamoDB con productos creados desde la app.
- Captura de Lambda mostrando invocaciones o logs en CloudWatch.
- Captura de API Gateway con la URL del API.
- Captura de la aplicacion en CloudFront haciendo crear, listar, actualizar y eliminar.

## Buenas practicas AWS aplicadas

- No hay credenciales hardcodeadas.
- Lambda usa rol IAM generado por SAM con permisos limitados a la tabla.
- DynamoDB usa `PAY_PER_REQUEST`, adecuado para pruebas y capa gratuita.
- S3 permanece privado; CloudFront accede mediante Origin Access Control.
- CloudFront fuerza HTTPS al usuario final.
- Logs de Lambda tienen retencion de 7 dias para controlar costos.

## Limpieza de recursos

Cuando termines la entrega, elimina el stack para evitar cargos:

```powershell
sam delete --stack-name crud-dynamodb-rubrica --region us-east-1
```

Si S3 no esta vacio, ejecuta antes:

```powershell
aws s3 rm s3://NOMBRE_DEL_BUCKET --recursive --region us-east-1
```

## Relacion con la rubrica

| Criterio | Como se cumple |
| --- | --- |
| Configuracion AWS capa gratuita | Serverless, DynamoDB on-demand, Lambda 128 MB, CloudFront PriceClass_100 |
| Despliegue accesible | CloudFront entrega una URL HTTPS publica |
| Servicio de computo | Lambda Node.js 20 |
| DynamoDB | Tabla con partition key `id` y cifrado administrado |
| CRUD | `POST`, `GET`, `PUT`, `DELETE` completos |
| Errores | Validaciones backend/frontend y respuestas JSON claras |
| Seguridad | IAM minimo, sin credenciales, S3 privado, HTTPS |
| Documentacion | Arquitectura, pasos, endpoints, evidencias y limpieza |
# crud-dynamodb-app
