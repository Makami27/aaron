# 06. Scaling and failures

## Hero: page weight and load time on throttled 3G

Measured with `tools/measure-hero.mjs`: real Chrome, 390×844 phone screen at 2x, cache off, CPU slowed 4x,
median of three runs. Throttling uses the Chrome DevTools numbers (Slow 3G: 400 kbit/s and 2 s delay, Fast 3G:
1.44 Mbit/s and 563 ms delay). Naive and final were measured one after the other on the same machine, a
busy 2-core laptop, against the production server with gzip. Compare the rows with each other; don't read them as absolute numbers.

| Version | Network | First paint | Watch visible | 3D turning | Downloaded |
|---------|---------|-------------|---------------|------------|------------|
| Naive (three.js in the main file, no poster) | Slow 3G | 15.4 s | 26.0 s | 26.0 s | 671 KB |
| **Final** | Slow 3G | **4.7 s** | **6.5 s** | skipped on purpose | **337 KB** |
| Naive | Fast 3G | 5.1 s | 7.6 s | 7.6 s | 671 KB |
| **Final** | Fast 3G | **1.7 s** | **1.9 s** | skipped on purpose | **337 KB** |
| Naive | Not throttled | 1.0 s | 1.6 s | 1.6 s | 671 KB |
| **Final** | Not throttled | **0.3 s** | **0.7 s** (first paint of the poster) | 2.3 s | 723 KB |

"Downloaded" is the whole landing page, including pictures below the hero. The trade-off shows in the last row:
on a fast line the final version downloads a little more (the poster, then the 3D) and the 3D starts 0.7 s later.

### How it got there

Measured while building, on Slow 3G, earlier the same day:

| Step | First paint | Watch visible |
|------|-------------|---------------|
| Naive | 12.6 s | 20.5 s |
| Poster, and three.js in its own late file | 8.0 s | 7.9 s |
| Plus a still copy of the hero in the HTML | 4.6 s | 6.4 s |

The naive numbers moved from 12.6 s to 15.4 s between the two sessions because the laptop got busier. That is
why the table above was measured back to back.

### What the buyer needs before the watch is visible

| File | Sent |
|------|------|
| HTML, with the hero in it | 1.3 KB |
| CSS | 2.2 KB |
| Poster (1200 px AVIF) | 44 KB |
| Font | 25 KB, does not block |
| **Needed for the hero** | **about 72 KB** |
| React and the shop's code | 86 KB, after |
| three.js and react-three-fiber | 261 KB, only on good connections |
| Watch model | 131 KB (233 KB before gzip, 2.0 MB as exported) |

## Load test: buyers fighting over stock

`npm run load-test -w server`: 200 buyers check out 10 units at once, then each payment's webhook is sent five
times at once. Three runs, server and database on the same laptop, whose CPU was at 100% from other programs.

| Run | Accepted | Refused | Webhooks answered 200 | Paid | Stock left | Checkout p50 / p95 |
|-----|----------|---------|-----------------------|------|------------|--------------------|
| 1 (cold) | 10 | 190 | 50 of 50 | 10 | 0 | 11.7 s / 12.1 s |
| 2 | 10 | 190 | 50 of 50 | 10 | 0 | 4.2 s / 5.4 s |
| 3 | 10 | 190 | 50 of 50 | 10 | 0 | 3.9 s / 5.1 s |

Correct every time: ten sold, never eleven. The waiting time is the honest part. All 200 want the same row, they
go through ten connections, and the CPU was already full. The numbers show correctness, not speed.

## What breaks first

### At 10x
- **The connection pool.** Ten connections. Requests queue in Node. Raise it, then add PgBouncer.
- **The hot row.** Buyers of one watch go one at a time. Each holds the lock for a few queries. Moving those into
  one SQL statement would shorten it.
- **The catalogue.** Every request recounts holds. Cache it for a few seconds: checkout checks again anyway.

### At 100x
- **Static files from Node.** Put a CDN in front.
- **A launch with thousands of buyers for ten watches.** Put a queue before checkout, so most never reach the lock.
- **`payment_events` and `orders` grow.** Archive delivered orders. The hold index only contains pending ones,
  so holds stay quick.
- **More than one server.** Holds and webhooks already work, because the rules live in PostgreSQL. The rate
  limits do not: they are counted in each server's memory.

## Failure modes

| What fails | What happens |
|------------|--------------|
| Paystack is down at checkout | The order is expired, the stock returns, the buyer sees "try again in a minute" |
| Server dies between saving the order and reaching Paystack | The hold lives until it expires, then the stock returns |
| Server dies during a webhook | Nothing is saved, Paystack sends again |
| Database down during a webhook | 500, Paystack sends again |
| Webhook delivered many times | One takes effect, all get 200 |
| Webhook forged or changed | 401, nothing saved, a warning in the log |
| Webhook never arrives | **Gap.** The order stays unpaid. Needs the reconciliation job |
| Buyer pays late | Paid if stock is free, otherwise `refund_due` |
| Admin removes units buyers are paying for | Refused |
| 3D model missing, broken or slow | The poster stays |
