.PHONY: run start ios android web typecheck install

NODE22 = ./scripts/with-node22.sh

install:
	$(NODE22) npm install

## Start Expo Go mode (phone QR) — Node 22
run start:
	$(NODE22) npx expo start --go

## Native development build (not Expo Go)
dev-client:
	$(NODE22) npx expo start --dev-client

ios:
	$(NODE22) npx expo start --go --ios

android:
	$(NODE22) npx expo start --go --android

web:
	$(NODE22) npx expo start --web

typecheck:
	$(NODE22) npx tsc --noEmit
