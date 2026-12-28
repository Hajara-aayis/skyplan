# Manual test cases
Record the result of each as Pass or Fail.

| ID | Steps | Expected | Result |
|---|---|---|---|
| TC01 | Window 23:00 to 01:00 | Times continue past midnight | |
| TC02 | Today, window already over | "Already passed" message | |
| TC03 | Today, window partly over | Only future times listed | |
| TC04 | Departure exactly 08:00 | Uses rain from 08:00 to 09:00 | |
| TC05 | Type "Kat" | Suggestions appear | |
| TC06 | Same start and destination | Error message | |
| TC07 | Deny location access | Helpful message | |
| TC08 | Save a route, reload | Route still listed | |
| TC09 | Go offline, search | Connection message | |
| TC10 | Narrow phone screen | No page-wide sideways scroll | |
| TC11 | Leave travel time empty | Estimate shown | |
| TC12 | Save the same route twice | No duplicate | |
| TC13 | Put invalid text in saved data | App still loads | |
| TC14 | Block geolocation support | Helpful error | |
| TC15 | Block the forecast request | Error shown | |
