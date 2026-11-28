using System.Globalization;
using System.Text.Json;
using Xunit;

namespace ForgeKC.Core.Tests;

/// <summary>
/// T1.10 — the second runner for the shared date vectors. The JSON is the same
/// file consumed by the Vitest suite; here the .NET framework is the
/// independent reference (DateOnly, ISOWeek) until the C# date kit lands in
/// W13. Failure means the vector file itself changed meaning.
/// </summary>
public sealed class DateVectorsTests
{
    private sealed record DateVectors(
        List<LeapYearCase> LeapYears,
        List<DaysInMonthCase> DaysInMonth,
        List<ParseCase> Parse,
        List<AddDaysCase> AddDays,
        List<AddMonthsCase> AddMonths,
        List<MonthGridCase> MonthGrid,
        List<IsoWeekCase> IsoWeek);

    private sealed record LeapYearCase(int Year, bool Leap);
    private sealed record DaysInMonthCase(int Year, int Month, int Days);
    private sealed record ParseCase(string Input, bool Valid, string? Iso);
    private sealed record AddDaysCase(string From, int Amount, string To);
    private sealed record AddMonthsCase(string From, int Amount, string To);
    private sealed record MonthGridCase(
        int Year,
        int Month,
        int FirstDayOfWeek,
        int Length,
        string FirstCell,
        string LastCell,
        List<string> Cells);
    private sealed record IsoWeekCase(string Date, int Week);

    private static DateVectors Load()
    {
        var path = Path.Combine(AppContext.BaseDirectory, "dates.json");
        Assert.True(File.Exists(path), $"missing test vectors: {path}");
        var json = File.ReadAllText(path);
        return JsonSerializer.Deserialize<DateVectors>(
                   json,
                   new JsonSerializerOptions { PropertyNameCaseInsensitive = true })
               ?? throw new InvalidOperationException("empty test vectors");
    }

    private static DateOnly ParseIso(string value) =>
        DateOnly.ParseExact(value, "yyyy-MM-dd", CultureInfo.InvariantCulture);

    private static string FormatIso(DateOnly value) =>
        value.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

    [Fact]
    public void TheVectorFileIsNotEmpty()
    {
        var vectors = Load();
        Assert.NotEmpty(vectors.LeapYears);
        Assert.NotEmpty(vectors.DaysInMonth);
        Assert.NotEmpty(vectors.Parse);
        Assert.NotEmpty(vectors.AddDays);
        Assert.NotEmpty(vectors.AddMonths);
        Assert.NotEmpty(vectors.MonthGrid);
        Assert.NotEmpty(vectors.IsoWeek);
    }

    [Fact]
    public void LeapYearsMatchTheFramework()
    {
        foreach (var item in Load().LeapYears)
            Assert.Equal(item.Leap, DateTime.IsLeapYear(item.Year));
    }

    [Fact]
    public void DaysInMonthMatchTheFramework()
    {
        foreach (var item in Load().DaysInMonth)
            Assert.Equal(item.Days, DateTime.DaysInMonth(item.Year, item.Month));
    }

    [Fact]
    public void ParseCasesMatchStrictIsoParsing()
    {
        foreach (var item in Load().Parse)
        {
            var ok = DateOnly.TryParseExact(
                item.Input,
                "yyyy-MM-dd",
                CultureInfo.InvariantCulture,
                DateTimeStyles.None,
                out var date);
            Assert.Equal(item.Valid, ok);
            if (ok)
            {
                Assert.NotNull(item.Iso);
                Assert.Equal(item.Iso, FormatIso(date));
            }
        }
    }

    [Fact]
    public void AddDaysMatchesTheFramework()
    {
        foreach (var item in Load().AddDays)
            Assert.Equal(item.To, FormatIso(ParseIso(item.From).AddDays(item.Amount)));
    }

    [Fact]
    public void AddMonthsClampsToTheEndOfTheMonth()
    {
        foreach (var item in Load().AddMonths)
            Assert.Equal(item.To, FormatIso(ParseIso(item.From).AddMonths(item.Amount)));
    }

    [Fact]
    public void MonthGridsStartOnTheRequestedWeekday()
    {
        foreach (var item in Load().MonthGrid)
        {
            var first = new DateOnly(item.Year, item.Month, 1);
            var offset = ((int)first.DayOfWeek - item.FirstDayOfWeek + 7) % 7;
            var start = first.AddDays(-offset);

            Assert.InRange(item.Cells.Count, 1, item.Length);
            Assert.Equal(item.FirstCell, FormatIso(start));
            Assert.Equal(item.LastCell, FormatIso(start.AddDays(item.Length - 1)));
            for (var i = 0; i < item.Cells.Count; i++)
                Assert.Equal(FormatIso(start.AddDays(i)), item.Cells[i]);
        }
    }

    [Fact]
    public void IsoWeeksMatchTheFramework()
    {
        foreach (var item in Load().IsoWeek)
        {
            var date = ParseIso(item.Date);
            Assert.Equal(item.Week, ISOWeek.GetWeekOfYear(date.ToDateTime(TimeOnly.MinValue)));
        }
    }
}
