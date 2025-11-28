export const MOCK_VAULT_ABI = [
  'function deposit(uint256 amount, address tokenAddress) external',
  'function getVaultBalance(address user, address tokenAddress) view returns (uint256)',
  'event Deposit(address indexed user, address indexed token, uint256 amount, uint256 vaultShares)'
];

export const ERC20_ABI = [
  'function approve(address spender, uint256 amount) external returns (bool)',
  'function allowance(address owner, address spender) external view returns (uint256)',
  'function balanceOf(address owner) external view returns (uint256)',
  'function decimals() view returns (uint8)'
];

export default { MOCK_VAULT_ABI, ERC20_ABI };
