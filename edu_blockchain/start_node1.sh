#!/bin/bash
geth --datadir ./node1 \
  --networkid 12345 \
  --port 30303 \
  --http --http.addr 127.0.0.1 --http.port 8545 --http.corsdomain "*" --http.api eth,net,web3,personal,miner \
  --mine --miner.etherbase 0x085E6b8bE8F102568e258bcD27F7C1c5F07F4b66 \
  --unlock 0x085E6b8bE8F102568e258bcD27F7C1c5F07F4b66 \
  --password ./node1/password.txt \
  --allow-insecure-unlock \
  --nodiscover
