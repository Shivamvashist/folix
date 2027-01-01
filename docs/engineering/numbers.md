# What Folix counts, and how to read it

Every number below is in the database already. Open Neon > the live project > SQL Editor and paste. Days are UTC.

## The waitlist

One row per email address in `waitlist`. `price_usd` and `feedback` are empty (null) when somebody skipped the question. Zero dollars is an answer.

```sql
-- Everybody, newest first
select created_at, name, email, price_usd, feedback from waitlist order by created_at desc;

-- How many, how many gave a price, and what they said (in the middle, and on average)
select count(*) as people, count(price_usd) as gave_a_price,
  percentile_cont(0.5) within group (order by price_usd) as middle, round(avg(price_usd)) as average
from waitlist;

-- Per day
select (created_at at time zone 'utc')::date as day, count(*) from waitlist group by 1 order by 1;
```

To take somebody off who asks for it: `delete from waitlist where email = 'their@address';`

## Visitors, sign-ups and the rest, by month

```sql
select to_char(day, 'YYYY-MM') as month,
  sum(month_visitors) as visitors, sum(first_visitors) as new_visitors, sum(visits) as visits
from site_visits group by 1 order by 1;

-- Sign-ups, deleted accounts, pages made, published and deleted
select to_char(day, 'YYYY-MM') as month, name, sum(total) from daily_counts group by 1, 2 order by 1, 2;

-- Accounts that were used in a month
select to_char(day, 'YYYY-MM') as month, count(distinct user_id) from user_days group by 1 order by 1;

-- Visitors of the waitlist page, and where they came from
select source, sum(month_visitors) as visitors, sum(visits) as visits
from site_visits where area = 'waitlist' group by 1 order by 2 desc;
```

## How a visitor is counted

| Column           | Counts                                                  | Add it up over |
| ---------------- | ------------------------------------------------------- | -------------- |
| `visits`         | Once a day per browser session                          | Anything       |
| `day_visitors`   | Different people on that day                            | One day only   |
| `month_visitors` | Different people in a month, on the day they first came | One month      |
| `first_visitors` | People who had never been here                          | Anything       |

The browser remembers the last day it was counted on and sends one word: new today, new this month, or new altogether. Nothing tells people apart, so there is no cookie banner to show. It follows that:

- It counts browsers. Somebody with a phone and a laptop is two visitors.
- Private windows, and Safari after a week without a visit, forget. The true number is a little lower.
- Browsers that block storage, and bots, are not counted at all.
- Each visitor belongs to the area where their visit began: `home`, `tour`, `waitlist`, `login` or `app`.
- Counting people began on 2 January 2027. Before that there are only visits.

Public portfolios count their own visits, in `portfolio_views`.
