const { ethers } = require("ethers");
async function main() {
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  const abi = [
    "function totalRecords() view returns (uint256)",
    "function getRecord(uint256) view returns (tuple(uint256 id, string studentId, string courseName, string institution, uint16 yearOfPassing, string grade, bytes32 documentHash, address issuedBy, uint256 issuedAt, bool isRevoked))"
  ];
  const contract = new ethers.Contract("0xA38273cD18Ab69D77F007CD3A6c2621963532dd1", abi, provider);
  const total = await contract.totalRecords();
  console.log("Total records on blockchain:", total.toString());
  if (total > 0) {
    const record1 = await contract.getRecord(1);
    console.log("Record 1:", record1);
  }
}
main();
