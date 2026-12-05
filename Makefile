#!/usr/bin/make -f

ENV_FILE := .env
API_PROJECT = ITUHomeBoard.Api
DATA_PROJECT = ITUHomeBoard.Models
DEPLOY_DIR ?= deploy

-include $(ENV_FILE)
export

.PHONY: deploy run-deploy

install:
	test -f .env || cp .env.example .env
	dotnet restore && dotnet workload restore && dotnet tool restore
	cd ./frontend && pnpm install
	docker compose --env-file .env -f docker/docker-compose.yaml pull

add-spartan-component:
	cd frontend && ng g @spartan-ng/cli:ui

run-db:
	docker compose --env-file .env -f docker/docker-compose.yaml up -d --wait postgres

stop-db:
	docker compose --env-file .env -f docker/docker-compose.yaml down

clean-db:
	docker compose --env-file .env -f docker/docker-compose.yaml down -v

create-migration:
	cd backend && dotnet ef migrations add $(NAME) --project $(DATA_PROJECT) --startup-project $(DATA_PROJECT)

db-update:
	cd backend && dotnet ef database update --project $(DATA_PROJECT) --startup-project $(DATA_PROJECT)
	
run-backend: run-db db-update
	dotnet run --project backend/$(API_PROJECT)/$(API_PROJECT).csproj

run-frontend:
	cd frontend && pnpm run start

run-frontend-host:
	cd frontend && ng serve --host ${HOST}

run: run-db db-update
	@trap '$(MAKE) stop-db' 0; $(MAKE) -j2 run-backend run-frontend
	
run-dev:
	$(MAKE) -j2 run-backend run-frontend

seed-db: clean-db run-db db-update
	cd backend && dotnet run --project $(API_PROJECT) --seed
	make stop-db

deploy:
	mkdir -p $(DEPLOY_DIR)/wwwroot
	cd frontend && pnpm run build
	cp -r frontend/dist/itu-home-board/browser/. $(DEPLOY_DIR)/wwwroot/
	dotnet publish backend/$(API_PROJECT)/$(API_PROJECT).csproj \
		-c Release \
		--use-current-runtime \
		--self-contained true \
		-p:PublishSingleFile=true \
		-p:IncludeNativeLibrariesForSelfExtract=true \
		-p:DebugType=None \
		-p:DebugSymbols=false \
		-o $(DEPLOY_DIR)

run-deploy: run-db deploy
	$(DEPLOY_DIR)/$(API_PROJECT)

build-docs:
	cd docs && latexmk -lualatex -interaction=nonstopmode -outdir=out ITU-phase-2-report.tex
	cp docs/out/ITU-phase-2-report.pdf docs/ITU-phase-2-report.pdf