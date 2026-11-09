// Written by scripts/build-content.ts. Do not edit.
import section0 from './01-bills-story.json'
import section1 from './02-there-is-a-solution.json'
import section2 from './03-more-about-alcoholism.json'
import checks2 from '../../../../content/checks/more-about-alcoholism.json'
import section3 from './04-we-agnostics.json'
import section4 from './05-how-it-works.json'
import checks4 from '../../../../content/checks/how-it-works.json'
import section5 from './06-into-action.json'
import checks5 from '../../../../content/checks/into-action.json'
import section6 from './07-working-with-others.json'
import section7 from './08-to-wives.json'
import checks7 from '../../../../content/checks/to-wives.json'
import section8 from './09-the-family-afterward.json'
import checks8 from '../../../../content/checks/the-family-afterward.json'
import section9 from './10-to-employers.json'
import checks9 from '../../../../content/checks/to-employers.json'
import section10 from './11-a-vision-for-you.json'
import checks10 from '../../../../content/checks/a-vision-for-you.json'
import type { CheckFile } from '../questions'
import type { Section } from '../types'

export const sections = [section0, section1, section2, section3, section4, section5, section6, section7, section8, section9, section10] as Section[]
export const checkFiles = [checks2, checks4, checks5, checks7, checks8, checks9, checks10] as CheckFile[]
