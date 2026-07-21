// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Escrow
/// @notice A trustless, two-party escrow. A buyer locks native funds naming a
///         seller and a deadline. The buyer can release funds to the seller
///         at any time, or reclaim them once the deadline has passed. There
///         is no arbiter, no admin, and no upgrade path — the contract is the
///         referee.
contract Escrow {
    enum Status {
        None, // deal id not used
        Locked, // funds deposited, awaiting buyer action
        Released, // funds sent to seller
        Reclaimed // funds returned to buyer after deadline
    }

    struct Deal {
        address buyer;
        address seller;
        uint256 amount;
        uint256 deadline; // unix timestamp after which buyer may reclaim
        Status status;
    }

    /// @dev dealId => Deal
    mapping(uint256 => Deal) public deals;

    /// @dev incrementing id counter, next id to assign
    uint256 public nextDealId;

    event DealCreated(
        uint256 indexed dealId,
        address indexed buyer,
        address indexed seller,
        uint256 amount,
        uint256 deadline
    );

    event DealReleased(uint256 indexed dealId, address indexed buyer, address indexed seller, uint256 amount);

    event DealReclaimed(uint256 indexed dealId, address indexed buyer, uint256 amount);

    error InvalidSeller();
    error InvalidAmount();
    error InvalidDeadline();
    error DealNotFound();
    error NotBuyer();
    error DealNotLocked();
    error DeadlineNotPassed();
    error TransferFailed();

    /// @notice Create a new deal by depositing native funds and naming a seller.
    /// @param seller The counterparty who will receive funds on release.
    /// @param secondsUntilDeadline How many seconds from now the deadline is set to.
    ///        After this point, if the buyer has not released, they may reclaim.
    /// @return dealId The id assigned to the newly created deal.
    function createDeal(address seller, uint256 secondsUntilDeadline) external payable returns (uint256 dealId) {
        // ---- checks ----
        if (seller == address(0) || seller == msg.sender) revert InvalidSeller();
        if (msg.value == 0) revert InvalidAmount();
        if (secondsUntilDeadline == 0) revert InvalidDeadline();

        // ---- effects ----
        dealId = nextDealId;
        nextDealId = dealId + 1;

        uint256 deadline = block.timestamp + secondsUntilDeadline;

        deals[dealId] = Deal({
            buyer: msg.sender,
            seller: seller,
            amount: msg.value,
            deadline: deadline,
            status: Status.Locked
        });

        // ---- interactions ----
        // none: funds already received as part of this call (msg.value)

        emit DealCreated(dealId, msg.sender, seller, msg.value, deadline);
    }

    /// @notice Buyer releases locked funds to the seller. Callable any time
    ///         before the deal is settled — the buyer does not have to wait
    ///         for the deadline to release early once satisfied.
    /// @param dealId The deal to release.
    function release(uint256 dealId) external {
        // ---- checks ----
        Deal storage deal = deals[dealId];
        if (deal.status == Status.None) revert DealNotFound();
        if (msg.sender != deal.buyer) revert NotBuyer();
        if (deal.status != Status.Locked) revert DealNotLocked();

        // ---- effects ----
        deal.status = Status.Released;
        uint256 amount = deal.amount;
        address seller = deal.seller;

        // ---- interactions ----
        (bool ok, ) = seller.call{value: amount}("");
        if (!ok) revert TransferFailed();

        emit DealReleased(dealId, deal.buyer, seller, amount);
    }

    /// @notice Buyer reclaims funds once the deadline has passed without release.
    /// @param dealId The deal to reclaim.
    function reclaim(uint256 dealId) external {
        // ---- checks ----
        Deal storage deal = deals[dealId];
        if (deal.status == Status.None) revert DealNotFound();
        if (msg.sender != deal.buyer) revert NotBuyer();
        if (deal.status != Status.Locked) revert DealNotLocked();
        if (block.timestamp < deal.deadline) revert DeadlineNotPassed();

        // ---- effects ----
        deal.status = Status.Reclaimed;
        uint256 amount = deal.amount;
        address buyer = deal.buyer;

        // ---- interactions ----
        (bool ok, ) = buyer.call{value: amount}("");
        if (!ok) revert TransferFailed();

        emit DealReclaimed(dealId, buyer, amount);
    }

    /// @notice Read a full deal record in one call.
    function getDeal(uint256 dealId) external view returns (Deal memory) {
        return deals[dealId];
    }
}
