namespace AcademicWarningApi.DTOs
{
    public record LoginRequestDto(string Username, string Password);

    public record UserResponseDto(
        int Id,
        string Username,
        string FullName,
        string Email,
        string Role,
        string StudentId,
        string ClassName
    );

    public record LoginResponseDto(
        string Status,
        UserResponseDto User,
        string Token
    );
}
