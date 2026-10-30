using System;
using System.Net.Http;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;

namespace AcademicWarningApi.Services
{
    public interface IAIServiceClient
    {
        Task<JsonDocument> PredictRiskAsync(object requestData);
        Task<JsonDocument> SimulateInterventionAsync(object requestData);
        Task<JsonDocument> GetBenchmarkAsync();
    }

    public class AIServiceClient : IAIServiceClient
    {
        private readonly HttpClient _httpClient;
        private readonly string _baseUrl;

        public AIServiceClient(HttpClient httpClient, IConfiguration configuration)
        {
            _httpClient = httpClient;
            _baseUrl = configuration.GetValue<string>("AIService:BaseUrl") ?? "http://127.0.0.1:8000";
        }

        public async Task<JsonDocument> PredictRiskAsync(object requestData)
        {
            var json = JsonSerializer.Serialize(requestData);
            var content = new StringContent(json, Encoding.UTF8, "application/json");
            var response = await _httpClient.PostAsync($"{_baseUrl}/predict-risk", content);
            response.EnsureSuccessStatusCode();
            var responseString = await response.Content.ReadAsStringAsync();
            return JsonDocument.Parse(responseString);
        }

        public async Task<JsonDocument> SimulateInterventionAsync(object requestData)
        {
            var json = JsonSerializer.Serialize(requestData);
            var content = new StringContent(json, Encoding.UTF8, "application/json");
            var response = await _httpClient.PostAsync($"{_baseUrl}/simulate-intervention", content);
            response.EnsureSuccessStatusCode();
            var responseString = await response.Content.ReadAsStringAsync();
            return JsonDocument.Parse(responseString);
        }

        public async Task<JsonDocument> GetBenchmarkAsync()
        {
            var response = await _httpClient.GetAsync($"{_baseUrl}/benchmark");
            response.EnsureSuccessStatusCode();
            var responseString = await response.Content.ReadAsStringAsync();
            return JsonDocument.Parse(responseString);
        }
    }
}
