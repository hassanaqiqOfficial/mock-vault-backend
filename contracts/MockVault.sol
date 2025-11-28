// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

interface IERC20 {
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

contract MockVault {
    event Deposit(address indexed user, address indexed token, uint256 amount, uint256 vaultShares);

    mapping(address => mapping(address => uint256)) public balances;

    function deposit(uint256 amount, address tokenAddress) external {
        require(amount > 0, "amount>0");
        IERC20(tokenAddress).transferFrom(msg.sender, address(this), amount);
        balances[msg.sender][tokenAddress] += amount;
        uint256 vaultShares = amount; // 1:1 for mock
        emit Deposit(msg.sender, tokenAddress, amount, vaultShares);
    }

    function getVaultBalance(address user, address tokenAddress) external view returns (uint256) {
        return balances[user][tokenAddress];
    }
}