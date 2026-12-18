// Present-day country codes for places that have already staged an edition,
// including co-hosts. Use today's country for a venue such as Sarajevo.
const codes = (s) => s.split(' ');

// https://www.fifa.com/en/tournaments/mens/worldcup
// https://www.fifa.com/en/tournaments/womens/womensworldcup
export const WORLD_CUP_HOSTS = {
  men: codes('URY ITA FRA BRA CHE SWE CHL GBR MEX DEU ARG ESP USA JPN KOR ZAF RUS QAT CAN'),
  women: codes('CHN SWE USA DEU CAN FRA AUS NZL'),
};

// Olympic Games editions and host cities, through Milano Cortina 2026.
// https://www.olympics.com/en/olympic-games
export const OLYMPIC_HOSTS = {
  summer: codes('GRC FRA USA GBR SWE BEL NLD DEU FIN AUS ITA JPN MEX CAN RUS KOR ESP CHN BRA'),
  winter: codes('FRA CHE USA DEU NOR ITA AUT JPN BIH CAN RUS KOR CHN'),
};

// UN M49 Caribbean region, restricted to independent island countries.
// https://unstats.un.org/unsd/methodology/m49/
export const CARIBBEAN_ISLAND_COUNTRIES = codes('ATG BHS BRB CUB DMA DOM GRD HTI JAM KNA LCA VCT TTO');

// The start and end dates of the administrations, from the Miller Center.
// A president whose term crossed 1900 can be an answer to both prompts.
// https://millercenter.org/president
export const US_PRESIDENTS_BY_ERA = {
  before1900: [
    'George Washington', 'John Adams', 'Thomas Jefferson', 'James Madison', 'James Monroe',
    'John Quincy Adams', 'Andrew Jackson', 'Martin Van Buren', 'William Henry Harrison',
    'John Tyler', 'James K. Polk', 'Zachary Taylor', 'Millard Fillmore', 'Franklin Pierce',
    'James Buchanan', 'Abraham Lincoln', 'Andrew Johnson', 'Ulysses S. Grant',
    'Rutherford B. Hayes', 'James A. Garfield', 'Chester A. Arthur', 'Grover Cleveland',
    'Benjamin Harrison', 'William McKinley',
  ],
  from1900: [
    'William McKinley', 'Theodore Roosevelt', 'William Howard Taft', 'Woodrow Wilson',
    'Warren G. Harding', 'Calvin Coolidge', 'Herbert Hoover', 'Franklin Delano Roosevelt',
    'Harry S. Truman', 'Dwight D. Eisenhower', 'John F. Kennedy', 'Lyndon B. Johnson',
    'Richard Nixon', 'Gerald Ford', 'Jimmy Carter', 'Ronald Reagan', 'George H. W. Bush',
    'Bill Clinton',
  ],
};
