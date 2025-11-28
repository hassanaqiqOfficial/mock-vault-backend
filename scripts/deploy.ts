import hardhat from 'hardhat';
const ethers = (hardhat as any).ethers;

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log('Deploying contracts with', deployer.address);

  const MockERC20 = await ethers.getContractFactory('MockERC20');
  const initialSupply = ethers.utils.parseEther('1000000');
  const token = await MockERC20.deploy('Mock DAI', 'mDAI', initialSupply);
  await token.deployed();
  console.log('MockERC20 deployed to', token.address);

  const MockVault = await ethers.getContractFactory('MockVault');
  const vault = await MockVault.deploy();
  await vault.deployed();
  console.log('MockVault deployed to', vault.address);

  console.log('\nSet the following in your .env:');
  console.log('MOCK_TOKEN_ADDRESS=' + token.address);
  console.log('MOCK_VAULT_ADDRESS=' + vault.address);
}

main().then(() => process.exit(0)).catch(err => { console.error(err); process.exit(1); });
