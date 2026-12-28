// Degree requirements and official sample plans, as data. Each major is copied by hand from that department's own
// pages and documents (listed in its `sources`), so a person can check every line against the original.
//
// Format of one major:
//   id, name, degree, college, track?, read? (date we copied it; else REQUIREMENTS_READ), effective, sources[{ title, url }],
//   totalCredits, sampleCredits? (the sample plan's total, for the tests)
//   subjects   the major's own subject codes (['BMGT']); Gen Ed slots that must be outside the major skip them
//   options?   [{ id, name, default?, adds?: [group ids], sample?, sampleCredits? }]  e.g. Psychology B.A. or B.S.; a track with its own
//              official plan gives its own `sample` (Accounting's CPA and Advisory tracks)
//   groups     the major's requirements, checked in order:
//     { id, title, kind: 'all', items: [item] }                 every item is needed
//     { id, title, kind: 'pick', count?, credits?, from?: [item or pattern], areas?, ... }   choose from a list
//       exclude [codes]        never counts (patterns too: 'ENGL398*')        excludeDept [subjects]   subjects that never count
//       where { prereq, notCrossListed }            checked against Testudo's course facts
//       areas { key: [items] } + areaTitles + areaRule { minAreas?, maxPerArea?, minPerArea?, only? }
//       limits [{ from, max }]  at most `max` picks from a sub-list
//       labs [codes], minLabs   lab courses within the group, and how many are needed
//       sameDept                every pick from one subject (CS upper-level concentration)
//       overlap [group ids]     may reuse courses those groups already counted
//       option                  only for that degree option (e.g. 'bs'), or a list of options
//       needsApproval [patterns], concentrations { name: [codes] }, minGrade, afterCredits, note
//       chooseFrom 'the department’s list of …'   the source says to pick from a list it doesn't print; with no
//                               `from`, the plan leaves the slot for you and says where the list is (never guessed)
//   benchmarks [{ by: credits, items, minGrade?, option?, note }]   courses due by a credit count (option: that degree or track, or a list)
//   rules      [{ type: 'totalCredits'|'upperLevelCredits'|'deptCredits'|'courseCount'|'maxPerTerm'|
//                       'maxCreditsPerTerm'|'combined'|'note', option?, ... }]   option: only for that degree option (or a list)
//   labs?      every lab course in the major (for per-semester lab limits)
//   repeatable? [codes or patterns] courses taken more than once that count each time (MUSC229*: an ensemble every semester)
//   unverified? { code: reason }  codes the source names that aren't in Testudo or PlanetTerp (kept as written)
//   sample     [{ label, items: [slot] }]   the department's sample plan, semester by semester
//
// An item is a course code, alternatives split by "|", and courses taken together joined by "+":
//   'CMSC131|CMSC133'   'PHYS260+PHYS261'   'MATH135+MATH136|MATH140+MATH141'
// A pattern uses x for any digit and * for any letter: 'CMSC4xx', 'STAT4xx', '****3xx', and 'BMGT448*' for any
// lettered topic (BMGT448X, BMGT448Y...). A pattern also matches an honors or topic letter on the end (CMSC4xx: CMSC498A).
// A sample-plan slot is an item, or a placeholder the plan builder fills in later:
//   '@DSHU'            a Gen Ed course (tags: '@DSHU+SCIS', '@DVUP|DVCC'; '@any' = any Gen Ed still needed)
//   '#cs-areas'        a course from that requirement group ('#psyc-themes/III' names an area, '/lab' needs a lab)
//   '#hist-intro@DSHS' a course from that group that is also that Gen Ed (the department's plan counts on it)
//   '~3', '~3:upper'   a free elective of 3 credits (upper = 300-400 level)
//   ':4' at the end of any slot sets its credits.
import computerScience from './computer-science.js';
import psychology from './psychology.js';
import finance from './finance.js';
import biologicalSciences from './biological-sciences.js';
import mechanicalEngineering from './mechanical-engineering.js';
// Robert H. Smith School of Business
import accounting from './accounting.js';
import informationSystems from './information-systems.js';
import internationalBusiness from './international-business.js';
import management from './management.js';
import marketing from './marketing.js';
import operationsManagement from './operations-management-and-business-analytics.js';
import supplyChainManagement from './supply-chain-management.js';
// College of Behavioral and Social Sciences
import economics from './economics.js';
import criminology from './criminology-and-criminal-justice.js';
import governmentAndPolitics from './government-and-politics.js';
// College of Information
import informationScience from './information-science.js';
// School of Public Health
import kinesiology from './kinesiology.js';
import publicHealthScience from './public-health-science.js';
// College of Arts and Humanities
import communication from './communication.js';
import english from './english.js';
import history from './history.js';
// More social sciences, journalism and public policy
import sociology from './sociology.js';
import journalism from './journalism.js';
import publicPolicy from './public-policy.js';
import m_anthropology from './anthropology.js';
import m_american_studies from './american-studies.js';
import m_philosophy from './philosophy.js';
import m_linguistics from './linguistics.js';
import m_african_american_studies from './african-american-studies.js';
import m_geographical_sciences from './geographical-sciences.js';
import m_art_history from './art-history.js';
import m_classics from './classics.js';
import m_chinese from './chinese.js';
import m_japanese from './japanese.js';
import m_arabic_studies from './arabic-studies.js';
import m_persian_studies from './persian-studies.js';
import m_cinema_and_media_studies from './cinema-and-media-studies.js';
import m_french_language_and_literature from './french-language-and-literature.js';
import m_german_studies from './german-studies.js';
import m_italian_studies from './italian-studies.js';
import m_russian_language_and_literature from './russian-language-and-literature.js';
import m_spanish_language_literatures_and_culture from './spanish-language-literatures-and-culture.js';
import m_jewish_studies from './jewish-studies.js';
import m_religions_of_the_ancient_middle_east from './religions-of-the-ancient-middle-east.js';
import m_romance_languages from './romance-languages.js';
import m_women_gender_and_sexuality_studies from './women-gender-and-sexuality-studies.js';
import m_studio_art from './studio-art.js';
import m_dance from './dance.js';
import m_theatre from './theatre.js';
import m_immersive_media_design from './immersive-media-design.js';
import m_philosophy_politics_and_economics from './philosophy-politics-and-economics.js';
import m_global_and_foreign_policy from './global-and-foreign-policy.js';
import m_social_data_science from './social-data-science.js';
import m_technology_and_information_design from './technology-and-information-design.js';
import m_aerospace_engineering from './aerospace-engineering.js';
import m_bioengineering from './bioengineering.js';
import m_biocomputational_engineering from './biocomputational-engineering.js';
import m_chemical_engineering from './chemical-engineering.js';
import m_civil_engineering from './civil-engineering.js';
import m_computer_engineering from './computer-engineering.js';
import m_electrical_engineering from './electrical-engineering.js';
import m_cyber_physical_systems_engineering from './cyber-physical-systems-engineering.js';
import m_fire_protection_engineering from './fire-protection-engineering.js';
import m_materials_science_and_engineering from './materials-science-and-engineering.js';
import m_mechatronics_engineering from './mechatronics-engineering.js';
import m_astronomy from './astronomy.js';
import m_atmospheric_and_oceanic_science from './atmospheric-and-oceanic-science.js';
import m_chemistry from './chemistry.js';
import m_biochemistry from './biochemistry.js';
import m_geology from './geology.js';
import m_physics from './physics.js';
import m_agricultural_and_resource_economics from './agricultural-and-resource-economics.js';
import m_agricultural_science_and_technology from './agricultural-science-and-technology.js';
import m_animal_science from './animal-science.js';
import m_environmental_science_and_technology from './environmental-science-and-technology.js';
import m_nutrition_and_food_science from './nutrition-and-food-science.js';
import m_fermentation_science from './fermentation-science.js';
import m_plant_science from './plant-science.js';
import m_landscape_architecture from './landscape-architecture.js';
import m_architecture from './architecture.js';
import m_real_estate_and_the_built_environment from './real-estate-and-the-built-environment.js';
import m_environmental_science_and_policy from './environmental-science-and-policy.js';
import m_elementary_education from './elementary-education.js';
import m_early_childhood_and_early_childhood_special_education from './early-childhood-and-early-childhood-special-education.js';
import m_art_education from './art-education.js';
import m_middle_school_education_mathematics_and_science from './middle-school-education-mathematics-and-science.js';
import m_elementary_middle_special_education from './elementary-middle-special-education.js';
import m_secondary_education_english from './secondary-education-english.js';
import m_secondary_education_mathematics from './secondary-education-mathematics.js';
import m_secondary_education_science from './secondary-education-science.js';
import m_secondary_education_social_studies from './secondary-education-social-studies.js';
import m_secondary_education_world_languages from './secondary-education-world-languages.js';
import m_family_health from './family-health.js';
import m_global_health from './global-health.js';
import m_public_health_practice from './public-health-practice.js';
import m_hearing_and_speech_sciences from './hearing-and-speech-sciences.js';
import m_human_development from './human-development.js';
import m_mathematics from './mathematics.js';
import m_music_liberal_arts_program from './music-liberal-arts-program.js';
import m_music_professional_program from './music-professional-program.js';
import m_music_education from './music-education.js';
import m_neuroscience from './neuroscience.js';

export const REQUIREMENTS = Object.fromEntries(
  [
    computerScience, psychology, finance, biologicalSciences, mechanicalEngineering,
    accounting, informationSystems, internationalBusiness, management, marketing, operationsManagement, supplyChainManagement,
    economics, criminology, governmentAndPolitics, informationScience, kinesiology, publicHealthScience,
    communication, english, history, sociology, journalism, publicPolicy,
    m_anthropology, m_american_studies, m_philosophy, m_linguistics, m_african_american_studies, m_geographical_sciences, m_art_history, m_classics, m_chinese, m_japanese, m_arabic_studies, m_persian_studies, m_cinema_and_media_studies, m_french_language_and_literature, m_german_studies, m_italian_studies, m_russian_language_and_literature, m_spanish_language_literatures_and_culture, m_jewish_studies, m_religions_of_the_ancient_middle_east, m_romance_languages, m_women_gender_and_sexuality_studies, m_studio_art, m_dance, m_theatre, m_immersive_media_design, m_philosophy_politics_and_economics, m_global_and_foreign_policy, m_social_data_science, m_technology_and_information_design, m_aerospace_engineering, m_bioengineering, m_biocomputational_engineering, m_chemical_engineering, m_civil_engineering, m_computer_engineering, m_electrical_engineering, m_cyber_physical_systems_engineering, m_fire_protection_engineering, m_materials_science_and_engineering, m_mechatronics_engineering, m_astronomy, m_atmospheric_and_oceanic_science, m_chemistry, m_biochemistry, m_geology, m_physics, m_agricultural_and_resource_economics, m_agricultural_science_and_technology, m_animal_science, m_environmental_science_and_technology, m_nutrition_and_food_science, m_fermentation_science, m_plant_science, m_landscape_architecture, m_architecture, m_real_estate_and_the_built_environment, m_environmental_science_and_policy, m_elementary_education, m_early_childhood_and_early_childhood_special_education, m_art_education, m_middle_school_education_mathematics_and_science, m_elementary_middle_special_education, m_secondary_education_english, m_secondary_education_mathematics, m_secondary_education_science, m_secondary_education_social_studies, m_secondary_education_world_languages, m_family_health, m_global_health, m_public_health_practice, m_hearing_and_speech_sciences, m_human_development, m_mathematics, m_music_liberal_arts_program, m_music_professional_program, m_music_education, m_neuroscience,
  ].map(p => [p.id, p]),
);

export const REQUIREMENTS_READ = '2026-12-04';
