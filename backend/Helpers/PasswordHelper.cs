using BCrypt.Net;

namespace AcademicWarningApi.Helpers
{
    /// <summary>
    /// Helper bảo mật mật khẩu dùng BCrypt (work factor 12).
    /// Hỗ trợ backward-compat với hash SHA-256 cũ trong giai đoạn chuyển đổi.
    /// </summary>
    public static class PasswordHelper
    {
        private const int WorkFactor = 12;

        /// <summary>Tạo BCrypt hash từ mật khẩu plain-text</summary>
        public static string HashPassword(string plainPassword)
        {
            return BCrypt.Net.BCrypt.HashPassword(plainPassword, WorkFactor);
        }

        /// <summary>
        /// Xác thực mật khẩu — hỗ trợ cả BCrypt lẫn SHA-256 cũ (backward-compat).
        /// Nếu hash cũ là SHA-256, tự động re-hash sang BCrypt.
        /// </summary>
        public static bool VerifyPassword(string plainPassword, string storedHash, out bool needsUpgrade)
        {
            needsUpgrade = false;

            // Thử BCrypt trước
            if (storedHash.StartsWith("$2"))
            {
                return BCrypt.Net.BCrypt.Verify(plainPassword, storedHash);
            }

            // Fallback SHA-256 cũ
            var legacyHash = ComputeSha256(plainPassword);
            if (legacyHash == storedHash)
            {
                needsUpgrade = true; // Cần upgrade lên BCrypt
                return true;
            }

            return false;
        }

        /// <summary>SHA-256 legacy — chỉ dùng cho backward-compat</summary>
        public static string ComputeSha256(string input)
        {
            using var sha = System.Security.Cryptography.SHA256.Create();
            var bytes = System.Text.Encoding.UTF8.GetBytes(input);
            var hash = sha.ComputeHash(bytes);
            return BitConverter.ToString(hash).Replace("-", "").ToLowerInvariant();
        }
    }
}
