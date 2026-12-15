# HomeBoard

A web app for managing a shared household: **finances** (shared expenses and balances), **shopping list**, **task board (kanban)** and **calendar**. Responsive UI for desktop and mobile. Team project for the User Interface Programming course (ITU) at FIT BUT.

**Tech stack:** Angular (TypeScript, spartan/ui, Tailwind), ASP.NET Core Web API (.NET 10), Entity Framework Core, PostgreSQL, Docker, Nix, GitHub Actions CI

## My contribution

I built the **interactive shopping list** on both the frontend and the backend:

- items grouped by category, inline editing of name and quantity, units, drag & drop between categories, undo after delete
- completing a purchase: entering the price, the payer and the people to split with, which creates a payment in the finance module
- loading, empty and error states, plus a mobile layout
- backend API, facades and repositories for shopping lists, categories and items

## Architecture

- `frontend/` – Angular SPA (pages, components, services and stores)
- `backend/ITUHomeBoard.Api` – REST controllers
- `backend/ITUHomeBoard.Core` – business logic (facades, services, request and response models, mappings)
- `backend/ITUHomeBoard.Models` – EF Core entities, repositories, migrations and the seeder
- `docker/` – PostgreSQL in Docker Compose

---

*The setup instructions below are in Czech.*

## Návod ke spuštění

### Požadavky

Vždy je potřeba:

- **Docker** a **Docker Compose** (databáze PostgreSQL běží v kontejneru)
- **make**
- **git**

Vývojové nástroje (.NET, Node.js, pnpm) lze získat dvěma způsoby:

- **Doporučeno – Nix + direnv:** všechny nástroje se ve správných verzích nainstalují automaticky podle `flake.nix`.
- **Ručně:** je potřeba nainstalovat přesně tyto verze:
  - .NET SDK 10.0.401
  - Node.js v24.20.0
  - pnpm 12.3.4

### Instalace

#### Linux / macOS

1. Nainstaluj:
   - [Nix](https://nixos.org/download/) a povol flakes:
     ```bash
     mkdir -p ~/.config/nix
     echo "experimental-features = nix-command flakes" >> ~/.config/nix/nix.conf
     ```
   - [direnv](https://direnv.net/docs/installation.html) a přidej hook do shellu (podle toho, jaký používáš):
     ```bash
     echo 'eval "$(direnv hook bash)"' >> ~/.bashrc   # bash
     echo 'eval "$(direnv hook zsh)"' >> ~/.zshrc     # zsh (výchozí na macOS)
     ```
   - Docker s Docker Compose (na macOS Docker Desktop nebo OrbStack, na Linuxu `docker` + `docker-compose-v2`).
2. Restartuj terminál.
3. Naklonuj repozitář a nainstaluj závislosti:
   ```bash
   git clone https://github.com/matejsoucek/home-board.git
   cd home-board
   direnv allow
   make install
   ```

#### Windows (WSL)

Na Windows je nejjednodušší pracovat ve WSL (testováno na Ubuntu).

1. Zapni WSL s Ubuntu (v PowerShellu `wsl --install -d Ubuntu`).
2. Ve WSL spusť tento skript, který nainstaluje Nix, make, direnv, Docker a Rider:
   ```bash
   sudo apt update && \
   sudo apt upgrade -y && \
   sudo apt install -y nix make direnv docker.io docker-compose-v2 && \
   sudo usermod -aG nix-users,docker "$USER" && \
   sudo systemctl enable --now nix-daemon.service && \
   sudo systemctl enable --now docker && \
   mkdir -p ~/.config/nix && \
   echo "experimental-features = nix-command flakes" >> ~/.config/nix/nix.conf && \
   echo 'eval "$(direnv hook bash)"' >> ~/.bashrc && \
   sudo snap install rider --classic
   ```
3. Restartuj WSL (v PowerShellu `wsl --shutdown` a pak WSL znovu otevři).
4. Naklonuj repozitář **do souborového systému WSL** (např. do `~`, ne do `/mnt/c/...`) a nainstaluj závislosti:
   ```bash
   git clone https://github.com/matejsoucek/home-board.git
   cd home-board
   direnv allow
   make install
   ```

#### Bez Nixu

Pokud Nix používat nechceš, nainstaluj ručně Docker, make a přesné verze .NET, Node.js a pnpm ze sekce [Požadavky](#požadavky)
(pnpm nejsnáze přes `corepack enable && corepack prepare pnpm@12.3.4 --activate`). Pak:

```bash
git clone https://github.com/matejsoucek/home-board.git
cd home-board
make install
```

### Konfigurace

`make install` vytvoří soubor `.env` podle `.env.example` (pokud ještě neexistuje). Obsahuje přístupové údaje k databázi:

```
POSTGRES_DB=itu
POSTGRES_USER=itu
POSTGRES_PASSWORD=change-me
POSTGRES_PORT=5432
POSTGRES_HOST=localhost
```

Pro lokální vývoj stačí výchozí hodnoty. Soubor `.env` se necommituje.

### Spuštění

Celá aplikace (databáze, migrace, backend i frontend) najednou:

```bash
make run
```

Po spuštění:

- frontend: <http://localhost:4200>
- backend (API): <http://localhost:5227>

`make run` po ukončení (Ctrl+C) zastaví i databázi. Jednotlivé části lze spouštět i zvlášť, každou v jiném terminálu:

```bash
make run-db         # databáze
make run-backend    # databáze + migrace + backend
make run-frontend   # frontend
```

#### Testovací data

Prázdnou databázi naplníš testovacími daty příkazem:

```bash
make seed-db
make run
```

`make seed-db` **smaže celou databázi**, znovu ji vytvoří a naplní ukázkovými daty. Na konci databázi zastaví, proto je potřeba aplikaci znovu spustit.
Přihlášení funguje jen přes uživatelské jméno, testovací uživatelé jsou `johnd`, `janes`, `bobj` a `alicew`.

### Otevření v IDE (Rider)

1. Ve WSL (Windows) nebo v terminálu (Linux/macOS) přejdi do složky s projektem.
2. (Jen Windows) Otevři ve Windows Rider.
3. Spusť v terminálu ve složce projektu `rider .`
4. (Jen Windows) Rider se zeptá, jestli chceš otevřít projekt z WSL – potvrď.

Rider spuštěný ze složky projektu díky direnv převezme nástroje z Nixu.

### Užitečné příkazy

| Příkaz | Co dělá |
|---|---|
| `make install` | vytvoří `.env`, nainstaluje závislosti backendu i frontendu a stáhne image databáze |
| `make run` | spustí databázi, migrace, backend i frontend |
| `make run-dev` | spustí backend i frontend (databáze už musí běžet) |
| `make run-db` / `make stop-db` | spustí / zastaví databázi |
| `make clean-db` | zastaví databázi a smaže její data |
| `make db-update` | aplikuje migrace na databázi |
| `make seed-db` | smaže databázi a naplní ji testovacími daty |
| `make create-migration NAME=Nazev` | vytvoří novou migraci |
| `make add-spartan-component` | přidá komponentu UI knihovny spartan |

### Řešení problémů

- **`docker: permission denied` (Linux/WSL):** uživatel ještě není ve skupině `docker`. Odhlas se a přihlas (ve WSL `wsl --shutdown`).
- **direnv nenačte prostředí:** ve složce projektu spusť `direnv allow` a zkontroluj, že máš v `~/.bashrc` / `~/.zshrc` hook pro direnv.
- **Port 5432, 5227 nebo 4200 je obsazený:** ukonči proces, který port používá, nebo změň `POSTGRES_PORT` v `.env`.
- **Po `make seed-db` se nejde přihlásit:** uživatelé mají nová ID, odhlas se a přihlas znovu.
