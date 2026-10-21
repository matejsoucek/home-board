using ITUHomeBoard.Core.Services.Users;
using Microsoft.AspNetCore.Mvc;

namespace ITUHomeBoard.Api.Controllers;

[ApiController]
[Route("users")]
public sealed class UsersController(UsersFacade facade) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetUsers()
    {
        var users = await facade.GetUsers();
        return Ok(users);
    }
    
    [HttpGet("{userId:guid}")]
    public async Task<IActionResult> GetUser(Guid userId)
    {
        var user = await facade.GetUser(userId);
        if (user is null) return NotFound($"User with id {userId} not found");
        return Ok(user);
    }    
    
    [HttpGet("{username}")]
    public async Task<IActionResult> GetUser(string username)
    {
        var user = await facade.GetUser(username);
        if (user is null) return NotFound($"User with username {username} not found");
        return Ok(user);
    }
}