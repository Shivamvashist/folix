import { fitLongestWord } from '../fit-name';
import { MessageBox } from '../message/message-box';
import { PullSend } from '../message/pull-send';
import { SCROLL_TOP } from '../page';
import { EditableLink, getMailto, isBetween, toAnchorId } from '../parts';
import { PlayButton } from './play';
import { Sheet } from './sheet';
import { ADDRESS, FOCUS, LINK, LOUD, MESSAGE_LOOK, QUIET, TITLE } from './style';
import { type PartProps, Points, ToolList, Tools } from './work';
import { Years } from './years';

export function Roles({ content, ui, strings, letter }: PartProps) {
  return (
    <Sheet ground="bare" side="right">
      <ol className="divide-y-3 divide-current">
        {content.experience.map((role, index) => {
          const path = `experience.${index}`;
          const id = toAnchorId('role', role.id);
          const title = role.company.trim() || role.role.trim();
          return (
            <li key={role.id} id={id} className={`group relative py-10 first:pt-0 last:pb-0 ${SCROLL_TOP}`}>
              <ui.ItemActions list="experience" index={index} label="role" />
              <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
                <h3
                  style={{
                    fontSize: `min(${fitLongestWord(title, letter, 78, 44)}, clamp(2.5rem, 5.4cqi, 5rem))`,
                  }}
                  className={`min-w-0 text-balance ${LOUD}`}
                >
                  <ui.Text
                    path={`${path}.company`}
                    value={role.company}
                    label="Company"
                    placeholder="Company"
                  />
                </h3>
                {ui.isEditing ? null : <PlayButton id={id} title={title} label="Play" />}
              </div>
              <div className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-3">
                <p className="text-[1.15rem] leading-snug">
                  <ui.Text
                    path={`${path}.role`}
                    value={role.role}
                    label="Role"
                    placeholder="Role"
                    className="font-semibold"
                  />
                  {isBetween(ui, role.role, role.period) ? <span className={QUIET}>, </span> : null}
                  <ui.Text
                    path={`${path}.period`}
                    value={role.period}
                    label="Period"
                    placeholder="2022 to now"
                    className={QUIET}
                  />
                </p>
                {ui.isEditing ? null : <Years id={id} />}
              </div>
              <div className="mt-7 grid grid-cols-1 gap-x-12 gap-y-8 @4xl:grid-cols-2">
                <div>
                  <Points ui={ui} path={path} item={role} />
                </div>
                <Tools ui={ui} path={path} item={role} strings={strings} />
              </div>
            </li>
          );
        })}
      </ol>
      <ui.AddItem list="experience" label="Add role" className="mt-6" />
    </Sheet>
  );
}

export function Skills({ content, ui, strings }: PartProps) {
  return (
    <Sheet ground="black">
      <div className="grid grid-cols-1 gap-x-12 gap-y-10 @4xl:grid-cols-2">
        {content.skills.map((group, index) => (
          <div key={group.id} className="group relative">
            <ui.ItemActions list="skills" index={index} label="skill group" />
            <ui.Text
              as="h3"
              path={`skills.${index}.group`}
              value={group.group}
              label="Skill group name"
              placeholder="Group name"
              className={`mb-4 text-3xl ${TITLE}`}
            />
            {ui.isEditing ? (
              <ui.Text
                as="p"
                path={`skills.${index}.items`}
                value={group.items.join(', ')}
                label="Skills, separated by commas"
                placeholder="Skills, separated by commas"
              />
            ) : (
              <ToolList items={group.items.filter((item) => item.trim() !== '')} strings={strings} />
            )}
          </div>
        ))}
      </div>
      <ui.AddItem list="skills" label="Add skill group" className="mt-6" />
    </Sheet>
  );
}

export function Schools({ content, ui }: PartProps) {
  return (
    <Sheet ground="bare" side="right">
      <ol className="space-y-8">
        {content.education.map((item, index) => {
          const path = `education.${index}`;
          return (
            <li key={item.id} className="group relative">
              <ui.ItemActions list="education" index={index} label="entry" />
              <h3 className={`text-[clamp(1.75rem,3.4cqi,3rem)] text-balance ${TITLE}`}>
                <ui.Text
                  path={`${path}.qualification`}
                  value={item.qualification}
                  label="Qualification"
                  placeholder="Qualification"
                />
              </h3>
              <p className={`mt-2 flex flex-wrap gap-x-4 text-[1.05rem] ${QUIET}`}>
                <ui.Text path={`${path}.school`} value={item.school} label="School" placeholder="School" />
                <ui.Text
                  path={`${path}.period`}
                  value={item.period}
                  label="Period"
                  placeholder="2016 to 2020"
                />
              </p>
            </li>
          );
        })}
      </ol>
      <ui.AddItem list="education" label="Add education" className="mt-6" />
    </Sheet>
  );
}

export function Contact({ content, ui, letter }: PartProps) {
  const mailto = getMailto(content);
  const { email } = content.basics;
  // The size says how long the address is, so a visitor gets it only with the address.
  const fontSize =
    ui.isEditing || mailto
      ? `min(${fitLongestWord(email, letter, 76, 40)}, clamp(1.75rem, 5cqi, 4.5rem))`
      : undefined;
  return (
    <Sheet ground="black">
      <ui.Text
        as="p"
        path="contact.invitation"
        value={content.contact.invitation}
        label="Invitation to get in touch"
        placeholder="Why should someone get in touch?"
        className="max-w-2xl text-[clamp(1.2rem,2.1cqi,1.6rem)] leading-snug text-pretty"
      />
      <p style={{ fontSize }} className={`mt-7 empty:hidden ${ADDRESS}`}>
        {ui.isEditing ? (
          <ui.Text path="basics.email" value={email} label="Email" placeholder="you@example.com" />
        ) : mailto ? (
          <a href={mailto} className={`${LINK} ${FOCUS}`}>
            {email}
          </a>
        ) : null}
      </p>
      <MessageBox
        ui={ui}
        name={content.basics.name}
        Send={PullSend}
        look={MESSAGE_LOOK}
        className="mt-12 max-w-xl"
      />
      <ul className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-lg">
        {content.basics.links.map((link, index) => (
          <li key={link.id} className="group relative">
            <EditableLink ui={ui} path={`basics.links.${index}`} link={link} className={`${LINK} ${FOCUS}`} />
            <ui.ItemActions list="basics.links" index={index} label="link" />
          </li>
        ))}
        <li>
          <ui.AddItem list="basics.links" label="Add link" />
        </li>
      </ul>
    </Sheet>
  );
}
