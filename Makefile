# AccessPath web — Angular 21 / Node.js 24.
#
# Contrato igual al Makefile de SplitWeb:
#   - `make` (sin argumentos) muestra la ayuda.
#   - En NixOS cada target entra solo en `nix develop` (el flake de este
#     directorio). `NIX_AUTO=0` desactiva el salto.
#   - Fuera de NixOS se usan las herramientas del PATH.

.PHONY: help nix-check install dev build test fmt clean

.DEFAULT_GOAL := help

SHELL := bash
.SHELLFLAGS := -e -o pipefail -c
# Un solo shell por recipe para que `exec nix develop` reemplace make entero.
.ONESHELL:

BLUE := $$(printf '\033[34m')
GREEN := $$(printf '\033[32m')
YELLOW := $$(printf '\033[33m')
RED := $$(printf '\033[31m')
NC := $$(printf '\033[0m')

ROOT := $(CURDIR)
NODE_MODULES := $(ROOT)/node_modules

# --- Deteccion de entorno ------------------------------------------------
ifeq ($(OS),Windows_NT)
IS_NIXOS := no
else
IS_NIXOS := $(shell test -f /etc/os-release && grep -qi '^ID=nixos' /etc/os-release && echo yes || echo no)
endif
IN_NIX_SHELL := $(shell echo "$${IN_NIX_SHELL:-}")

NIX_AUTO ?= 1
define nix_reexec
@if [ "$(IS_NIXOS)" = "yes" ] && [ -z "$(IN_NIX_SHELL)" ] && [ "$(NIX_AUTO)" = "1" ] && [ -f flake.nix ] && command -v nix >/dev/null 2>&1; then \
	echo "$(YELLOW)→ Entrando en nix develop...$(NC)"; \
	exec env -u IN_NIX_SHELL NIX_AUTO=0 nix --extra-experimental-features 'nix-command flakes' develop -c "$(MAKE)" --no-print-directory $(MAKECMDGOALS); \
fi
endef

# --- Ayuda --------------------------------------------------------------
help: ## Show this help
	@echo ""
	@echo "$(BLUE)AccessPath web$(NC) — Angular 21 / Node.js 24"
	@echo ""
	@printf "  $(GREEN)%-18s$(NC) %s\n" "install" "npm ci si falta node_modules"
	@printf "  $(GREEN)%-18s$(NC) %s\n" "dev" "ng serve en http://localhost:4200"
	@printf "  $(GREEN)%-18s$(NC) %s\n" "build" "ng build (dist/accesspath-web)"
	@printf "  $(GREEN)%-18s$(NC) %s\n" "test" "ng test (vitest, una pasada)"
	@printf "  $(GREEN)%-18s$(NC) %s\n" "fmt" "prettier --write"
	@printf "  $(RED)%-18s$(NC) %s\n" "clean" "Borrar dist/ y .angular/cache"
	@echo ""
	@printf "  $(BLUE)%-18s$(NC) %s\n" "nix-check" "Sistema, shell y herramientas"
	@echo ""

# --- Diagnostico --------------------------------------------------------
nix-check:
	@echo "$(BLUE)Sistema:$(NC)"
	@if [ "$(IS_NIXOS)" = "yes" ]; then \
	  if [ -n "$(IN_NIX_SHELL)" ]; then echo "  NixOS (nix develop) ✓"; \
	  else echo "  NixOS (fuera del shell) — los targets entran solos"; fi; \
	else echo "  no-NixOS — se usan las herramientas del PATH"; fi
	@echo "$(BLUE)Herramientas:$(NC)"
	@for t in node npm; do \
	  if command -v $$t >/dev/null 2>&1; then echo "  $$t ✓ ($$($$t --version))"; else echo "  $$t (no en PATH)"; fi; \
	done

# --- Ciclo de vida ------------------------------------------------------
install: ## npm ci si falta node_modules
	$(call nix_reexec)
	@if [ -d "$(NODE_MODULES)/@angular/cli" ]; then \
	  echo "  node_modules listo."; \
	else \
	  echo "$(YELLOW)Instalando dependencias con npm ci...$(NC)"; \
	  npm ci; \
	fi

dev: ## ng serve
	$(call nix_reexec)
	@$(MAKE) --no-print-directory install
	@npm start

build: ## ng build
	$(call nix_reexec)
	@$(MAKE) --no-print-directory install
	@npm run build

test: ## ng test (una pasada)
	$(call nix_reexec)
	@$(MAKE) --no-print-directory install
	@npm test -- --watch=false

fmt: ## prettier --write
	$(call nix_reexec)
	@$(MAKE) --no-print-directory install
	@npm run format

clean: ## Borrar dist/ y .angular/cache
	@rm -rf dist .angular/cache .cache/tmp
	@echo "$(GREEN)Limpiado.$(NC)"
