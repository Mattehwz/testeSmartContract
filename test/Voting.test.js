const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Voting Contract", function () {
  let Voting, voting, owner, addr1, addr2;

  beforeEach(async function () {
    Voting = await ethers.getContractFactory("Voting");
    [owner, addr1, addr2] = await ethers.getSigners();
    voting = await Voting.deploy();
  });

  it("Should create a proposal", async function () {
    await voting.createProposal("Proposal 1");
    const proposal = await voting.proposals(0);
    expect(proposal.description).to.equal("Proposal 1");
    expect(proposal.active).to.be.true;
  });

  it("Should allow voting and emit event", async function () {
    await voting.createProposal("Proposal 1");
    await expect(voting.connect(addr1).vote(0))
      .to.emit(voting, "Voted")
      .withArgs(addr1.address, 0);
    const proposal = await voting.proposals(0);
    expect(proposal.voteCount).to.equal(1);
  });

  it("Should revert if already voted", async function () {
    await voting.createProposal("Proposal 1");
    await voting.connect(addr1).vote(0);
    await expect(voting.connect(addr1).vote(0)).to.be.revertedWith("Already voted");
  });
});