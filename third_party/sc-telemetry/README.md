# Star Citizen telemetry protocol

`proto/` holds the telemetry protocol files from Cloud Imperium Games'
[sc-stardeck-plugin](https://github.com/cig-oss/sc-stardeck-plugin) (`crates/sc-telemetry-proto/proto`,
commit 8e7c47f9f8834e31eb4363d9aff0d7fbd1ffc78b), unchanged. They are licensed under the Star Citizen
Developer Terms in `LICENSE.txt`, not under this repository's own terms.

`companion/gen/` is Python code generated from them with grpcio-tools 1.86.1:

    python -m grpc_tools.protoc -I third_party/sc-telemetry/proto --python_out=companion/gen \
        third_party/sc-telemetry/proto/sc/game/telemetry/v1/api.proto \
        third_party/sc-telemetry/proto/sc/game/telemetry/v1/types.proto

SC Dashboard is an independent community project. It is not endorsed or supported by RSI or Cloud Imperium Games.
