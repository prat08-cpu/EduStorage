'use strict';

const { Contract } = require('fabric-contract-api');

class SimpleContract extends Contract {

    async InitLedger(ctx) {
        let timestamp;
        if (typeof ctx.stub.getTxDate === 'function') {
            timestamp = ctx.stub.getTxDate().toISOString();
        } else {
            const txTime = ctx.stub.getTxTimestamp();
            const seconds = txTime.seconds.low !== undefined ? txTime.seconds.low : txTime.seconds;
            timestamp = new Date(seconds * 1000).toISOString();
        }

        const transactions = [
            {
                ID: 'tx1',
                User: 'admin',
                Action: 'System Init',
                Timestamp: timestamp,
                Details: 'Fabric ledger initialized for simple transactions'
            },
        ];

        for (const tx of transactions) {
            tx.docType = 'transaction';
            await ctx.stub.putState(tx.ID, Buffer.from(JSON.stringify(tx)));
            console.info(`Asset ${tx.ID} initialized`);
        }
    }

    // Create a new simple transaction record
    async CreateTransaction(ctx, id, user, action, details) {
        const exists = await this.TransactionExists(ctx, id);
        if (exists) {
            throw new Error(`The transaction ${id} already exists`);
        }

        let timestamp;
        if (typeof ctx.stub.getTxDate === 'function') {
            timestamp = ctx.stub.getTxDate().toISOString();
        } else {
            const txTime = ctx.stub.getTxTimestamp();
            const seconds = txTime.seconds.low !== undefined ? txTime.seconds.low : txTime.seconds;
            timestamp = new Date(seconds * 1000).toISOString();
        }

        const tx = {
            ID: id,
            User: user,
            Action: action,
            Timestamp: timestamp,
            Details: details,
            docType: 'transaction',
        };

        await ctx.stub.putState(id, Buffer.from(JSON.stringify(tx)));
        return JSON.stringify(tx);
    }

    // Read a transaction by ID
    async ReadTransaction(ctx, id) {
        const txJSON = await ctx.stub.getState(id);
        if (!txJSON || txJSON.length === 0) {
            throw new Error(`The transaction ${id} does not exist`);
        }
        return txJSON.toString();
    }

    // Check if a transaction exists
    async TransactionExists(ctx, id) {
        const txJSON = await ctx.stub.getState(id);
        return txJSON && txJSON.length > 0;
    }

    // Get all transactions
    async GetAllTransactions(ctx) {
        const allResults = [];
        // range query with empty string for startKey and endKey does an open-ended query of all assets in the chaincode namespace.
        const iterator = await ctx.stub.getStateByRange('', '');
        let result = await iterator.next();
        while (!result.done) {
            const strValue = Buffer.from(result.value.value.toString('utf8')).toString('utf8');
            let record;
            try {
                record = JSON.parse(strValue);
            } catch (err) {
                console.log(err);
                record = strValue;
            }
            allResults.push(record);
            result = await iterator.next();
        }
        return JSON.stringify(allResults);
    }
}

module.exports = SimpleContract;
