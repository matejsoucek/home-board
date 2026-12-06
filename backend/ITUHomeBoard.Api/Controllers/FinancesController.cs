// Author: Filip Vondrák (xvondr00)

using ITUHomeBoard.Core.Models.Requests.Finances;
using ITUHomeBoard.Core.Models.Responses.Finances;
using ITUHomeBoard.Core.Services.Finances;

using Microsoft.AspNetCore.Mvc;

namespace ITUHomeBoard.Api.Controllers;

[ApiController]
[Route("finances")]
public class FinancesController(FinancesFacade facade) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType<List<PaymentResponse>>(statusCode: StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPayments([FromQuery] Guid userId, CancellationToken cancellationToken = default)
    {
        var payments = await facade.GetPayments(userId, cancellationToken);
        return Ok(payments);
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType<PaymentDetailResponse>(statusCode: StatusCodes.Status200OK)]
    [ProducesResponseType(statusCode: StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetPayment(Guid id, [FromQuery] Guid? requestUserId, CancellationToken cancellationToken = default)
    {
        var payment = await facade.GetPaymentDetail(id, requestUserId, cancellationToken);
        if (payment is null) return NotFound($"Payment with id {id} not found.");
        return Ok(payment);
    }

    [HttpPut("{id:guid}")]
    [ProducesResponseType<PaymentDetailResponse>(statusCode: StatusCodes.Status200OK)]
    [ProducesResponseType(statusCode: StatusCodes.Status400BadRequest)]
    [ProducesResponseType(statusCode: StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdatePayment(
        Guid id,
        [FromBody] UpdatePaymentRequest request,
        [FromQuery] Guid? requestUserId = null,
        CancellationToken cancellationToken = default)
    {
        var updated = await facade.UpdatePayment(id, request, requestUserId, cancellationToken);
        if (updated is null) return NotFound($"Payment with id {id} or specified users not found.");
        return Ok(updated);
    }

    [HttpGet("users")]
    [ProducesResponseType<List<UserBalanceResponse>>(statusCode: StatusCodes.Status200OK)]
    public async Task<IActionResult> GetUsersBalances(CancellationToken cancellationToken = default)
    {
        var users = await facade.GetUsersWithBalance(cancellationToken);
        return Ok(users);
    }

    [HttpGet("users/{userId:guid}")]
    [ProducesResponseType<UserBalanceDetailResponse>(statusCode: StatusCodes.Status200OK)]
    [ProducesResponseType(statusCode: StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetUserBalance(Guid userId, CancellationToken cancellationToken = default)
    {
        var user = await facade.GetUserDetailedBalance(userId, cancellationToken);
        if (user is null) return NotFound();
        return Ok(user);
    }

    [HttpPost]
    [ProducesResponseType<PaymentDetailResponse>(statusCode: StatusCodes.Status201Created)]
    [ProducesResponseType(statusCode: StatusCodes.Status400BadRequest)]
    [ProducesResponseType(statusCode: StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CreatePayment(
        [FromBody] CreatePaymentRequest request,
        [FromQuery] Guid? requestUserId = null,
        CancellationToken cancellationToken = default)
    {
        var created = await facade.CreatePayment(request, requestUserId, cancellationToken);
        if (created is null) return NotFound("User not found or invalid user list.");
        return StatusCode(StatusCodes.Status201Created, created);
    }

    [HttpPost("{id:guid}/cancel")]
    [ProducesResponseType(statusCode: StatusCodes.Status202Accepted)]
    [ProducesResponseType(statusCode: StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CancelPayment(Guid id, CancellationToken cancellationToken = default)
    {
        var updated = await facade.SetPaymentRemoved(id, removed: true, cancellationToken);
        if (!updated) return NotFound($"Payment with id {id} not found.");
        return Accepted();
    }

    [HttpPost("{id:guid}/restore")]
    [ProducesResponseType(statusCode: StatusCodes.Status202Accepted)]
    [ProducesResponseType(statusCode: StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RestorePayment(Guid id, CancellationToken cancellationToken = default)
    {
        var updated = await facade.SetPaymentRemoved(id, removed: false, cancellationToken);
        if (!updated) return NotFound($"Payment with id {id} not found.");
        return Accepted();
    }
}