const hre = require("hardhat");
const fs = require("fs");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contracts with the account:", deployer.address);

  const EduRecords = await hre.ethers.getContractFactory("EduRecords");
  const eduRecords = await EduRecords.deploy();

  await eduRecords.waitForDeployment();
  const address = await eduRecords.getAddress();

  console.log("EduRecords deployed to:", address);

  // Save the address and ABI to the web UI folder later
  const data = {
    address: address,
    abi: JSON.parse(EduRecords.interface.formatJson())
  };
  fs.writeFileSync("../contractData.json", JSON.stringify(data, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
