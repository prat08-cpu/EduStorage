#!/bin/bash
geth --datadir ./node2 \
  --networkid 12345 \
  --port 30304 \
  --http --http.addr 127.0.0.1 --http.port 8546 --http.corsdomain "*" --http.api eth,net,web3,personal \
  --unlock 0x6Aa82aD2Fd841Ce80F531d8a6Ef7ace25E287B10 \
  --password ./node2/password.txt \
  --allow-insecure-unlock \
  --nodiscover \
  --bootnodes "enode://9f3ffcb905f40fcc7857b0f22ae9e8bcabae35de5e14ed1e60e9a5f8ca983140c2d7d735bf7251b0ef1c9c5e68266000c586128b4dcd83c52e9af5da8f976910@127.0.0.1:30303"
