# Paso a paso de la entrega

## 1. Preparar AWS

1. Crear o usar una cuenta AWS con capa gratuita.
2. Crear un usuario IAM administrativo para despliegue o usar AWS IAM Identity Center.
3. Configurar AWS CLI con `aws configure`.
4. Confirmar la identidad con `aws sts get-caller-identity`.

## 2. Preparar el proyecto

```powershell
npm install
npm test
```

## 3. Desplegar backend e infraestructura

```powershell
sam build
sam deploy --guided --stack-name crud-dynamodb-rubrica --region us-east-1 --capabilities CAPABILITY_IAM
```

Recursos creados:

- Tabla DynamoDB.
- Funcion Lambda.
- API Gateway HTTP.
- Bucket S3 privado.
- Distribucion CloudFront HTTPS.

## 4. Publicar frontend

```powershell
.\scripts\deploy-frontend.ps1 -StackName crud-dynamodb-rubrica -Region us-east-1
```

El script obtiene la URL del API, actualiza `frontend/config.js` y sincroniza los archivos al bucket S3.

## 5. Probar CRUD

1. Abrir la URL `FrontendUrl` que entrega CloudFormation.
2. Crear un producto.
3. Verificar que aparece en el listado.
4. Editar precio o stock.
5. Eliminar el producto con confirmacion.
6. Revisar la tabla DynamoDB en la consola AWS.

## 6. Evidencias para entregar

- URL de CloudFront funcionando.
- URL del repositorio GitHub.
- Capturas de la app usando Create, Read, Update y Delete.
- Captura de DynamoDB con datos.
- Captura del stack CloudFormation creado.
- Captura de Lambda/API Gateway.

## 7. Limpieza para evitar costos

```powershell
sam delete --stack-name crud-dynamodb-rubrica --region us-east-1
```

Si el bucket tiene archivos, vaciarlo primero:

```powershell
aws s3 rm s3://NOMBRE_DEL_BUCKET --recursive --region us-east-1
```
