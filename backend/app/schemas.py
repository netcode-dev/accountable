from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import (
    MISSING,
    BaseModel,
    ConfigDict,
    Field,
    NaiveDatetime,
    StringConstraints,
    model_validator,
)

from . import clock

Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]
Status = Literal["lead", "qualified", "customer"]
LoggedType = Literal["note", "call", "email"]
ActivityType = Literal["note", "call", "email", "stage_change"]

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
Text = Annotated[str, StringConstraints(strip_whitespace=True, max_length=5000)]
Description = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=5000)
]
Cents = Annotated[int, Field(ge=0, le=10**14)]
Probability = Annotated[int, Field(ge=0, le=100)]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid")


# Update models: a field left out stays as it is, and null is only valid where typed


class OrganizationCreate(Input):
    name: Name
    website: Text = ""
    industry: Text = ""
    notes: Text = ""


class OrganizationUpdate(Input):
    name: Name | MISSING = MISSING
    website: Text | MISSING = MISSING
    industry: Text | MISSING = MISSING
    notes: Text | MISSING = MISSING


class ContactCreate(Input):
    name: Name
    email: Text = ""
    phone: Text = ""
    job_title: Text = ""
    organization_id: int | None = None
    status: Status = "lead"


class ContactUpdate(Input):
    name: Name | MISSING = MISSING
    email: Text | MISSING = MISSING
    phone: Text | MISSING = MISSING
    job_title: Text | MISSING = MISSING
    organization_id: int | None = None
    status: Status | MISSING = MISSING


class DealCreate(Input):
    name: Name
    organization_id: int | None = None
    contact_id: int | None = None
    stage: Stage = "new"
    value_cents: Cents = 0
    probability: Probability | None = None
    expected_close_date: date | None = None
    actual_close_date: date | None = None


class DealUpdate(Input):
    name: Name | MISSING = MISSING
    organization_id: int | None = None
    contact_id: int | None = None
    stage: Stage | MISSING = MISSING
    value_cents: Cents | MISSING = MISSING
    probability: Probability | None = None
    expected_close_date: date | None = None
    actual_close_date: date | None = None


class DealMove(Input):
    stage: Stage
    position: Annotated[int, Field(ge=0, le=10**9)]


class ActivityCreate(Input):
    type: LoggedType
    contact_id: int | None = None
    deal_id: int | None = None
    description: Description
    occurred_at: NaiveDatetime = Field(default_factory=clock.now)
    follow_up_date: date | None = None
    done: bool = False

    @model_validator(mode="after")
    def one_parent(self):
        if (self.contact_id is None) == (self.deal_id is None):
            raise ValueError("Link the activity to one contact or one deal")
        return self


class ActivityUpdate(Input):
    type: LoggedType | MISSING = MISSING
    description: Description | MISSING = MISSING
    occurred_at: NaiveDatetime | MISSING = MISSING
    follow_up_date: date | None = None
    done: bool | MISSING = MISSING


class Organization(BaseModel):
    id: int
    created_at: datetime
    added_by: str | None
    name: str
    website: str
    industry: str
    notes: str


class Contact(BaseModel):
    id: int
    created_at: datetime
    added_by: str | None
    name: str
    email: str
    phone: str
    job_title: str
    organization_id: int | None
    organization_name: str | None
    status: Status


class Deal(BaseModel):
    id: int
    created_at: datetime
    added_by: str | None
    name: str
    organization_id: int | None
    organization_name: str | None
    contact_id: int | None
    contact_name: str | None
    stage: Stage
    value_cents: int
    probability: int
    expected_close_date: date | None
    actual_close_date: date | None
    position: int


class Activity(BaseModel):
    id: int
    created_at: datetime
    added_by: str | None
    type: ActivityType
    contact_id: int | None
    contact_name: str | None
    deal_id: int | None
    deal_name: str | None
    organization_name: str | None
    description: str
    occurred_at: datetime
    follow_up_date: date | None
    done: bool


class OrganizationDetail(Organization):
    contacts: list[Contact]
    deals: list[Deal]


class ContactDetail(Contact):
    deals: list[Deal]
    activities: list[Activity]


class DealDetail(Deal):
    activities: list[Activity]


class MonthWon(BaseModel):
    month: str
    deals: int
    revenue_cents: int


class FunnelStage(BaseModel):
    stage: Stage
    value_cents: int


class FollowUps(BaseModel):
    overdue: list[Activity]
    upcoming: list[Activity]


class Dashboard(BaseModel):
    open_deals: int
    open_value_cents: int
    expected_revenue_cents: float
    months: list[MonthWon]
    funnel: list[FunnelStage]
    closing_soon: list[Deal]
    follow_ups: FollowUps
    recent_activity: list[Activity]


class Me(BaseModel):
    id: str
    name: str
    email: str
    time_zone: str


class Match(BaseModel):
    id: int
    name: str


class SearchResults(BaseModel):
    organizations: list[Match]
    contacts: list[Match]
    deals: list[Match]
