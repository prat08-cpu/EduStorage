#!/bin/bash
set -e

export COMPOSE_PROJECT_NAME=fabric

echo "Starting Fabric test network..."
cd fabric-samples/test-network

# Bring down any existing network
./network.sh down

# Bring up the network with Certificate Authorities (CA)
./network.sh up createChannel -c mychannel -ca

echo "Deploying simple-transactions chaincode..."
# We use the chaincode we just created in ../chaincode-javascript
./network.sh deployCC -ccn simple-transactions -ccp ../../chaincode-javascript/ -ccl javascript

echo "Fabric network is up and chaincode is deployed!"
