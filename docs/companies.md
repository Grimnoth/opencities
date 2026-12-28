# Using OpenCities at a company

**Yes, you can use OpenCities in a commercial product, for free.** There is no key, no contract to sign and nobody to ask. In return, you show a credit, and if you publish changed city data, you share those changes.

This page explains the licenses in plain words. It is not legal advice and adds no terms of its own. The licenses themselves decide: the [MIT License](../LICENSE) for the code and the [Open Database License 1.0 (ODbL)](https://opendatacommons.org/licenses/odbl/1-0/) for the city data.

## Two licenses

| | The code | The city data |
| --- | --- | --- |
| **What it is** | The viewer, the `opencities` package and the tools that build places | Buildings, streets, parks, heights and everything else in `places/` |
| **License** | MIT | ODbL, because it is built on OpenStreetMap |
| **Sell what you make** | Yes | Yes |
| **Keep your own code closed** | Yes | Yes. The ODbL covers data, not your software |
| **What you must do** | Keep the copyright and license text with copies of the code | Show the credit, and share changes to the data that you publish |

## What you must do, by what you make

| What you make | Credit | Share data |
| --- | --- | --- |
| Something only people inside your company use | Not required | No |
| A website, app or game that shows our cities as they are | Yes, where people can see it | No. The link to OpenCities in the credit shows people where to get the data |
| Pictures, videos or print | Yes, in the picture, caption, description or end credits | No, if the city data is as we publish it |
| A product that shows city data you changed, such as corrected heights | Yes | Yes. Offer the changed data, or a file with your changes, for free under the ODbL |
| A download, API or dataset that gives people the city data itself | Yes, with a link to the ODbL and our notices kept | Yes. The city data in it stays under the ODbL |

[ATTRIBUTION.md](../ATTRIBUTION.md) has the credit to copy. In the package, `city.credit` has it ready, with the place's other sources.

## Common questions

**Does our own data become open?**
Not because it sits next to ours. Sales figures, customer lists, sensor readings or a design for a new tower can stay private, even when you show them on our map. It is different when you mix your data into ours, such as adding your own building outlines where ours are missing, and then publish the result. The combined buildings may then have to be shared under the ODbL. OpenStreetMap's [guideline on combining data](https://osmfoundation.org/wiki/Licence/Community_Guidelines/Collective_Database_Guideline_Guideline) has examples of both.

**Does our game or app become open source?**
No. Your code, art, characters and story stay yours, under any terms you like. Only the city data keeps its license.

**Can we ship city files inside an app or game?**
Yes. Put the credit and a link to the ODbL in the credits or about screen. If your app locks its files, such as with copy protection, people must also be able to get the same city data unlocked. If you didn't change it, link to where OpenCities publishes it. If you did, offer your version.

**Can we keep our own copy of the data?**
Yes, and for a product people depend on, we suggest it. Our cities change as people improve them, and we don't promise that opencities.dev is always up.

**Can we train a model on it?**
The ODbL doesn't exclude any kind of use. OpenStreetMap's [guideline](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines) asks you to credit the data in the model's documentation, and to share a training set under the ODbL if you publish it.

**Can we say we work with OpenCities?**
You can say that you use it, and "Built with OpenCities" is welcome. Don't suggest that OpenCities or its contributors made or endorse your product.

**Is the data guaranteed to be right?**
No. The code and the data both come "as is", without any warranty. Some heights are estimates, and window patterns and most wall colors are typical of the place. Don't rely on it for safety, navigation, surveying or construction.

## What is not included

- **The music and the avatars** on opencities.dev, and **the portraits of the core builders**. Please don't reuse them.
- **Other people's rights,** such as trademarks on a building's name or logo. The ODbL doesn't cover those.

## For your legal team

- **Sources:** some places also use open data from cities and mapping agencies, which have credit lines of their own. They are in `sources` in each place's `place.json`, in its `SOURCES.md` where there is one, and in [DATA-LICENSE.md](../DATA-LICENSE.md).
- **Code from others:** the notices are in `THIRD-PARTY.md` in the npm package and in [DATA-LICENSE.md](../DATA-LICENSE.md).
- **The parts of the ODbL behind this page:** commercial use is 3.1, notices 4.2, credit 4.3, sharing 4.4 to 4.6, locked files 4.7, and warranty 7 and 8.
- **We can't waive the terms.** Much of the data belongs to OpenStreetMap's contributors and other sources, so OpenCities can't offer it under a different license.

Something unclear? [Open an issue](https://github.com/william-wei-zhu/opencities/issues). Issues are public, so leave out anything confidential.
