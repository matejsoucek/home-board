namespace ITUHomeBoard.Models.Models.Interfaces;

public interface IEntity
{
    public Guid Id { get; set; }
    
    public DateTime? CreatedAt { get; set; }
}