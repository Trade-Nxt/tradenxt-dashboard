# TradeNxt Dashboard - Azure Container Registry Deployment

## 🚀 Setup Azure Container Registry

```bash
az login
az group create --name tradenxt-rg --location eastus
az acr create --resource-group tradenxt-rg --name tradenxtregistry --sku Basic
az acr update --name tradenxtregistry --admin-enabled true
az acr credential show --name tradenxtregistry
```

## 🐳 Build and Push

### Manual

```bash
az acr login --name tradenxtregistry
docker build -t tradenxtregistry.azurecr.io/tradenxt-dashboard:latest .
docker push tradenxtregistry.azurecr.io/tradenxt-dashboard:latest
```

### GitHub Actions

Add secrets:
- `AZURE_CREDENTIALS`
- `ACR_USERNAME`
- `ACR_PASSWORD`

## 🌐 Deploy

```bash
az appservice plan create --name tradenxt-dashboard-plan --resource-group tradenxt-rg --sku B1 --is-linux

az webapp create \
  --resource-group tradenxt-rg \
  --plan tradenxt-dashboard-plan \
  --name tradenxt-dashboard \
  --deployment-container-image-name tradenxtregistry.azurecr.io/tradenxt-dashboard:latest

az webapp config container set \
  --name tradenxt-dashboard \
  --resource-group tradenxt-rg \
  --docker-custom-image-name tradenxtregistry.azurecr.io/tradenxt-dashboard:latest \
  --docker-registry-server-url https://tradenxtregistry.azurecr.io \
  --docker-registry-server-user <username> \
  --docker-registry-server-password <password>
```

## 💰 Cost

| Service | Monthly (INR) |
|---------|--------------|
| ACR | ₹400 |
| App Service B1 | ₹1,200 |
| **Total** | **₹1,600** |
