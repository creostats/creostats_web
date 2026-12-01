import { ExampleCreatorCard } from '@/components/example-creator-card';
import { exampleCreator } from '@/lib/example-creator';
import { themes } from '@/lib/site';

export function Preview() {
  return <div className="mobile-preview hero-phone">
    <div className="phone-camera" aria-hidden="true"/>
    <div className="phone-screen" tabIndex={0} role="region" aria-label="Example creator website"
      style={{background:themes[exampleCreator.theme][0]}}>
      <ExampleCreatorCard/>
    </div>
    <div className="phone-home" aria-hidden="true"/>
  </div>;
}
