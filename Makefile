.PHONY: run run-backend run-app install seed test health stop

## Start backend (watch mode)
run run-backend:
	$(MAKE) -C backend run

## Start Expo app
run-app:
	$(MAKE) -C app run

install:
	$(MAKE) -C backend install
	$(MAKE) -C app install || (cd app && npm install)

seed:
	$(MAKE) -C backend seed

test:
	$(MAKE) -C backend test

health:
	$(MAKE) -C backend health

stop:
	$(MAKE) -C backend stop
