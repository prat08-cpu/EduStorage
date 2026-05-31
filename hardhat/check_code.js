const { ethers } = require("ethers");
async function main() {
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  const abi = [ "function totalRecords() view returns (uint256)", "function owner() view returns (address)" ];
  const contract = new ethers.Contract("0xA38273cD18Ab69D77F007CD3A6c2621963532dd1", abi, provider);
  const total = await contract.totalRecords();
  const owner = await contract.owner();
  console.log("Total records:", total.toString());
  console.log("Owner:", owner);
}
main();
