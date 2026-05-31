const express = require('express');
const cors = require('cors');
const { connect } = require('@hyperledger/fabric-gateway');
const { newGrpcConnection, newIdentity, newSigner, channelName, chaincodeName } = require('./fabricClient');

const app = express();
app.use(cors());
app.use(express.json());

let gateway;
let network;
let contract;

async function initFabric() {
    const grpcConn = await newGrpcConnection();
    const identity = await newIdentity();
    const signer = await newSigner();

    gateway = connect({
        client: grpcConn,
        identity: identity,
        signer: signer,
        evaluateOptions: () => {
            return { deadline: Date.now() + 5000 }; 
        },
        endorseOptions: () => {
            return { deadline: Date.now() + 15000 }; 
        },
        submitOptions: () => {
            return { deadline: Date.now() + 5000 }; 
        },
        commitStatusOptions: () => {
            return { deadline: Date.now() + 60000 }; 
        },
    });

    network = gateway.getNetwork(channelName);
    contract = network.getContract(chaincodeName);
    console.log('Connected to Fabric network');
}

app.get('/api/transactions', async (req, res) => {
    try {
        const resultBytes = await contract.evaluateTransaction('GetAllTransactions');
        const resultJson = new TextDecoder().decode(resultBytes);
        res.json(JSON.parse(resultJson));
    } catch (error) {
        console.error('Failed to get transactions:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/transactions', async (req, res) => {
    const { id, user, action, details } = req.body;
    try {
        const resultBytes = await contract.submitTransaction('CreateTransaction', id, user, action, details);
        const resultJson = new TextDecoder().decode(resultBytes);
        res.json(JSON.parse(resultJson));
    } catch (error) {
        console.error('Failed to create transaction:', error);
        res.status(500).json({ error: error.message });
    }
});

const PORT = 3001;

initFabric().then(() => {
    app.listen(PORT, () => {
        console.log(`Fabric API Gateway running on port ${PORT}`);
    });
}).catch(console.error);

// handle shutdown
process.on('SIGINT', () => {
    if (gateway) {
        gateway.close();
    }
    process.exit(0);
});
