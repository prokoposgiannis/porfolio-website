FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /src
COPY PortfolioApi.csproj .
RUN dotnet restore
COPY . .
RUN dotnet publish -c Release -o /app --no-restore -p:OpenApiGenerateDocuments=false

FROM mcr.microsoft.com/dotnet/aspnet:11.0
WORKDIR /app
# The app user must own /app so SQLite can create Data/portfolio.db.
COPY --from=build --chown=$APP_UID /app .
# A new volume takes the ownership of this folder, so the app user can write to it.
RUN mkdir /data && chown $APP_UID /data
USER $APP_UID
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "PortfolioApi.dll"]
