const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

describe("Escrow", function () {
  async function deployFixture() {
    const [buyer, seller, stranger] = await ethers.getSigners();
    const Escrow = await ethers.getContractFactory("Escrow");
    const escrow = await Escrow.deploy();
    return { escrow, buyer, seller, stranger };
  }

  it("creates a deal and locks funds", async function () {
    const { escrow, buyer, seller } = await deployFixture();
    const amount = ethers.parseEther("1");

    await expect(escrow.connect(buyer).createDeal(seller.address, 3600, { value: amount }))
      .to.emit(escrow, "DealCreated")
      .withArgs(0, buyer.address, seller.address, amount, anyUint());

    const deal = await escrow.getDeal(0);
    expect(deal.buyer).to.equal(buyer.address);
    expect(deal.seller).to.equal(seller.address);
    expect(deal.amount).to.equal(amount);
    expect(deal.status).to.equal(1); // Locked
  });

  it("rejects zero-value deposits, zero address seller, and self as seller", async function () {
    const { escrow, buyer, seller } = await deployFixture();
    await expect(
      escrow.connect(buyer).createDeal(seller.address, 3600, { value: 0 })
    ).to.be.revertedWithCustomError(escrow, "InvalidAmount");

    await expect(
      escrow.connect(buyer).createDeal(ethers.ZeroAddress, 3600, { value: 1 })
    ).to.be.revertedWithCustomError(escrow, "InvalidSeller");

    await expect(
      escrow.connect(buyer).createDeal(buyer.address, 3600, { value: 1 })
    ).to.be.revertedWithCustomError(escrow, "InvalidSeller");
  });

  it("lets the buyer release funds to the seller", async function () {
    const { escrow, buyer, seller } = await deployFixture();
    const amount = ethers.parseEther("1");
    await escrow.connect(buyer).createDeal(seller.address, 3600, { value: amount });

    await expect(escrow.connect(buyer).release(0)).to.changeEtherBalances([seller], [amount]);

    const deal = await escrow.getDeal(0);
    expect(deal.status).to.equal(2); // Released
  });

  it("blocks anyone but the buyer from releasing", async function () {
    const { escrow, buyer, seller, stranger } = await deployFixture();
    await escrow.connect(buyer).createDeal(seller.address, 3600, { value: 1 });

    await expect(escrow.connect(seller).release(0)).to.be.revertedWithCustomError(escrow, "NotBuyer");
    await expect(escrow.connect(stranger).release(0)).to.be.revertedWithCustomError(escrow, "NotBuyer");
  });

  it("blocks reclaim before the deadline, allows it after", async function () {
    const { escrow, buyer, seller } = await deployFixture();
    const amount = ethers.parseEther("1");
    await escrow.connect(buyer).createDeal(seller.address, 3600, { value: amount });

    await expect(escrow.connect(buyer).reclaim(0)).to.be.revertedWithCustomError(escrow, "DeadlineNotPassed");

    await time.increase(3601);

    await expect(escrow.connect(buyer).reclaim(0)).to.changeEtherBalances([buyer], [amount]);
  });

  it("blocks touching a settled deal again", async function () {
    const { escrow, buyer, seller } = await deployFixture();
    await escrow.connect(buyer).createDeal(seller.address, 3600, { value: 1 });
    await escrow.connect(buyer).release(0);

    await expect(escrow.connect(buyer).release(0)).to.be.revertedWithCustomError(escrow, "DealNotLocked");
    await expect(escrow.connect(buyer).reclaim(0)).to.be.revertedWithCustomError(escrow, "DealNotLocked");
  });

  it("reverts on an unknown deal id", async function () {
    const { escrow, buyer } = await deployFixture();
    await expect(escrow.connect(buyer).release(999)).to.be.revertedWithCustomError(escrow, "DealNotFound");
  });
});

// helper because chai-matchers' anyUint isn't imported by name above
function anyUint() {
  const { anyUint } = require("@nomicfoundation/hardhat-chai-matchers/withArgs");
  return anyUint;
}