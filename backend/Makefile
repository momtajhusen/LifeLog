.PHONY: run install seed test build start stop health

PORT ?= 4100

## Start backend in watch mode (http://localhost:$(PORT))
run:
	@test -f .env || (echo "Missing .env — copy .env.example first: cp .env.example .env"; exit 1)
	npm run dev

## Install dependencies
install:
	npm install

## Seed system asset types + demo assets/documents (all categories)
seed:
	npm run seed

## Run tests
test:
	npm test

## Compile TypeScript
build:
	npm run build

## Start compiled server (production-style)
start: build
	npm start

## Quick health check
health:
	@curl -sf http://127.0.0.1:$(PORT)/api/v1/health | python3 -m json.tool

## Kill process on PORT (if stuck)
stop:
	@-lsof -ti tcp:$(PORT) | xargs kill 2>/dev/null; echo "Stopped anything on :$(PORT)"
