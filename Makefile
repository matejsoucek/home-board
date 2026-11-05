#!/usr/bin/make -f

ENV_FILE := .env
API_PROJECT = ITUHomeBoard.Api
DATA_PROJECT = ITUHomeBoard.Models

-include $(ENV_FILE)
export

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